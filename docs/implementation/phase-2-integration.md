# EveStore - Phase 2: Frontend Integration

**Duration:** 2 weeks  
**Status:** ⬜ Pending

---

## Overview

Connect the existing frontend to the new backend API, replacing localStorage mock data.

---

## 2.1 API Client Setup

### Install Dependencies
```bash
npm install axios
```

### Create Axios Instance
```javascript
// src/api/client.js
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// Request interceptor
api.interceptors.request.use(config => {
  const token = localStorage.getItem('eve_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor
api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      // Try refresh token
      // Or redirect to login
    }
    return Promise.reject(error);
  }
);
```

---

## 2.2 Auth Context Integration

### Update AuthContext
```javascript
// Replace localStorage with API calls
const login = async ({ email, password }) => {
  const response = await api.post('/auth/login', { email, password });
  const { accessToken, refreshToken, user } = response.data;
  
  localStorage.setItem('eve_access_token', accessToken);
  localStorage.setItem('eve_refresh_token', refreshToken);
  setCurrentUser(user);
  
  return user;
};
```

---

## 2.3 Cart Context Integration

### Cart Merge Flow

```
1. Guest logs in to Frontend
2. Frontend sends POST /auth/login to Backend
3. Backend returns { accessToken, cart }

4. If Guest has cart in localStorage:
   - Frontend sends POST /cart/merge to Backend
   - Backend merges guest cart with user cart
   - Backend returns merged cart

5. Frontend updates CartContext with new cart data
```

---

## 2.4 Product Service Updates

```javascript
// src/api/productsService.js
import api from './client';

export const getProducts = async (params) => {
  const response = await api.get('/products', { params });
  return response.data;
};

export const getProductById = async (id) => {
  const response = await api.get(`/products/${id}`);
  return response.data;
};
```

---

## 2.5 Order Integration

```javascript
export const placeOrder = async (orderData) => {
  const response = await api.post('/orders', orderData);
  return response.data;
};

export const getOrders = async () => {
  const response = await api.get('/orders');
  return response.data;
};
```

---

## 2.6 Environment Variables

```bash
# .env.production
REACT_APP_API_URL=https://api.evestore.com
```

---

## Checklist

- [ ] Axios client configured
- [ ] Auth interceptors working
- [ ] Cart merge on login
- [ ] Products from API
- [ ] Orders from API
- [ ] Wishlist synced
- [ ] Addresses from API
- [ ] localStorage dependency removed

---

## Next Steps

After Phase 2, proceed to [Phase 3: Payments](./phase-3-payments.md)
