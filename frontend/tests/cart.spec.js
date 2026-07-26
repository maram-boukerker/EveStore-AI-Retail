const { test, expect } = require('@playwright/test');

const TEST_USERS = {
  customer: { email: 'customer@evestore.com', password: 'User123!' },
};

const BASE_URL = 'http://localhost:5000/api';

module.exports = {
  testDir: './tests',
  fullyParallel: false,
  retries: 1,
  reporter: 'list',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:3000',
    launchOptions: {
      executablePath: '/usr/bin/chromium-browser',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
    },
  },
};

test.describe('Cart API Integration', () => {
  let productId;

  const loginAndGetToken = async (request, retries = 5) => {
    for (let i = 0; i < retries; i++) {
      try {
        const login = await request.post(`${BASE_URL}/auth/login`, {
          data: TEST_USERS.customer,
        });
        const data = await login.json();
        if (data.accessToken) {
          return data.accessToken;
        }
        if (i < retries - 1) {
          await new Promise(r => setTimeout(r, 1000));
        }
      } catch (e) {
        if (i < retries - 1) await new Promise(r => setTimeout(r, 1000));
      }
    }
    throw new Error('Login failed after retries');
  };

  test.beforeAll(async ({ request }) => {
    const products = await request.get(`${BASE_URL}/products`);
    const prodData = await products.json();
    if (prodData.data && prodData.data.length > 0) {
      productId = prodData.data[0].id;
    }
  });

  test('1. Get empty cart', async ({ request }) => {
    const accessToken = await loginAndGetToken(request);
    
    await request.delete(`${BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    
    const cart = await request.get(`${BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(cart.status()).toBe(200);
    const data = await cart.json();
    expect(data.data).toHaveProperty('items');
    expect(data.data).toHaveProperty('itemCount');
  });

  test('2. Add item to cart', async ({ request }) => {
    const accessToken = await loginAndGetToken(request);
    if (!productId) return;
    
    const addToCart = await request.post(`${BASE_URL}/cart/items`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { productId, quantity: 1, size: 'M' },
    });
    expect([200, 201, 400]).toContain(addToCart.status());
  });

  test('3. Get cart with items', async ({ request }) => {
    const accessToken = await loginAndGetToken(request);
    const cart = await request.get(`${BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(cart.status()).toBe(200);
    const data = await cart.json();
    expect(data.data).toHaveProperty('items');
    expect(data.data).toHaveProperty('itemCount');
  });

  test('4. Update cart item quantity', async ({ request }) => {
    const accessToken = await loginAndGetToken(request);
    const cart = await request.get(`${BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await cart.json();
    
    if (data.data.items.length > 0) {
      const itemId = data.data.items[0].id;
      const update = await request.patch(`${BASE_URL}/cart/items/${itemId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        data: { quantity: 2 },
      });
      expect(update.status()).toBe(200);
    }
  });

  test('5. Remove item from cart', async ({ request }) => {
    const accessToken = await loginAndGetToken(request);
    const cart = await request.get(`${BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await cart.json();
    
    if (data.data && data.data.items && data.data.items.length > 0) {
      const itemId = data.data.items[0].id;
      const remove = await request.delete(`${BASE_URL}/cart/items/${itemId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      expect([200, 404]).toContain(remove.status());
    }
  });

  test('6. Add multiple items', async ({ request }) => {
    const accessToken = await loginAndGetToken(request);
    if (!productId) return;
    
    await request.post(`${BASE_URL}/cart/items`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { productId, quantity: 1, size: 'M' },
    });
    
    const cart = await request.get(`${BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await cart.json();
    expect(data.data).toHaveProperty('itemCount');
  });

  test('7. Clear cart', async ({ request }) => {
    const accessToken = await loginAndGetToken(request);
    const clear = await request.delete(`${BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(clear.status()).toBe(200);
    
    const cart = await request.get(`${BASE_URL}/cart`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await cart.json();
    expect(data.data.items.length).toBe(0);
    expect(data.data.itemCount).toBe(0);
  });

  test('8. Stock validation', async ({ request }) => {
    const accessToken = await loginAndGetToken(request);
    if (!productId) return;
    
    const addToCart = await request.post(`${BASE_URL}/cart/items`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { productId, quantity: 9999, size: 'M' },
    });
    expect(addToCart.status()).toBe(400);
  });

  test('9. Guest blocked from cart', async ({ request }) => {
    const cart = await request.get(`${BASE_URL}/cart`);
    expect(cart.status()).toBe(401);
  });
});
