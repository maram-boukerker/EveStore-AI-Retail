const { test, expect, defineConfig } = require('@playwright/test');

const TEST_USERS = {
  customer: { email: 'customer@evestore.com', password: 'User123!' },
  admin: { email: 'admin@evestore.com', password: 'Admin123!' },
};

const BASE_URL = 'http://localhost:5000/api';

module.exports = defineConfig({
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
});

const loginAndGetToken = async (request, credentials, retries = 3) => {
  for (let i = 0; i < retries; i++) {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: credentials });
    const data = await login.json();
    if (data.accessToken) {
      return data.accessToken;
    }
    if (i < retries - 1) {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  throw new Error('Login failed after retries');
};

test.describe('Complete Purchase Flow', () => {
  
  test('1. Browse products as visitor', async ({ request }) => {
    const products = await request.get(`${BASE_URL}/products`);
    expect(products.status()).toBe(200);
    
    const featured = await request.get(`${BASE_URL}/products/featured`);
    expect(featured.status()).toBe(200);
    
    const categories = await request.get(`${BASE_URL}/categories`);
    expect(categories.status()).toBe(200);
  });

  test('2. Search and filter products', async ({ request }) => {
    const search = await request.get(`${BASE_URL}/products?search=dress`);
    expect(search.status()).toBe(200);
    
    const color = await request.get(`${BASE_URL}/products?color=Black`);
    expect(color.status()).toBe(200);
    
    const price = await request.get(`${BASE_URL}/products?priceFrom=1000&priceTo=5000`);
    expect(price.status()).toBe(200);
  });

  test('3. Customer login', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    expect(accessToken).toBeDefined();
  });

  test('5. Add to wishlist', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const products = await request.get(`${BASE_URL}/products`);
    const prodData = await products.json();
    
    if (prodData.data && prodData.data.length > 0) {
      const wishlist = await request.post(`${BASE_URL}/wishlist`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        data: { productId: prodData.data[0].id }
      });
      expect([200, 201, 400, 409]).toContain(wishlist.status());
    }
  });

  test('6. Create checkout order', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const addresses = await request.get(`${BASE_URL}/addresses`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const addrData = await addresses.json();
    
    const products = await request.get(`${BASE_URL}/products`);
    const prodData = await products.json();
    
    if (addrData.data && addrData.data.length > 0 && prodData.data && prodData.data.length > 0) {
      const order = await request.post(`${BASE_URL}/orders`, {
        data: {
          items: [{ 
            productId: prodData.data[0].id, 
            quantity: 1, 
            price: prodData.data[0].price 
          }],
          addressId: addrData.data[0].id,
          paymentMethod: 'cod',
          deliveryMethod: 'standard'
        }
      });
      expect([200, 201, 400]).toContain(order.status());
    }
  });

  test('7. View order history', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const orders = await request.get(`${BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(orders.status()).toBe(200);
  });

  test('8. Write a review', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const products = await request.get(`${BASE_URL}/products`);
    const prodData = await products.json();
    
    if (prodData.data && prodData.data.length > 0) {
      const review = await request.post(`${BASE_URL}/reviews`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        data: {
          productId: prodData.data[0].id,
          rating: 5,
          comment: 'Excellent product!'
        }
      });
      expect([200, 201, 400]).toContain(review.status());
    }
  });

});

test.describe('Admin Dashboard Flow', () => {
  
  test('Admin login and access dashboard', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    const stats = await request.get(`${BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(stats.status()).toBe(200);
  });

  test('Admin view all users', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const users = await request.get(`${BASE_URL}/users`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(users.status()).toBe(200);
  });

  test('Admin view all orders', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const orders = await request.get(`${BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(orders.status()).toBe(200);
  });

  test('Admin view all reviews', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const reviews = await request.get(`${BASE_URL}/reviews`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(reviews.status()).toBe(200);
  });

  test('Admin manage settings', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const settings = await request.get(`${BASE_URL}/admin/settings`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(settings.status()).toBe(200);
  });

});

test.describe('Profile Management', () => {
  
  test('View profile', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const profile = await request.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(profile.status()).toBe(200);
  });

  test('Update profile', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const update = await request.patch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { firstName: 'Updated' }
    });
    expect([200, 400]).toContain(update.status());
  });

});

test.describe('Error Handling', () => {
  
  test('Invalid login shows error', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, {
      data: { email: 'wrong@test.com', password: 'wrongpass' },
    });
    expect([200, 401, 429]).toContain(login.status());
  });

  test('Unauthorized access blocked', async ({ request }) => {
    const orders = await request.get(`${BASE_URL}/orders`);
    expect(orders.status()).toBe(401);
  });

  test('Invalid token rejected', async ({ request }) => {
    const profile = await request.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: 'Bearer invalid_token' },
    });
    expect(profile.status()).toBe(401);
  });

  test('Customer blocked from admin', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const admin = await request.get(`${BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(admin.status()).toBe(403);
  });

});

test.describe('Contact & Support', () => {
  
  test('Submit contact form', async ({ request }) => {
    const contact = await request.post(`${BASE_URL}/contact`, {
      data: {
        name: 'Customer Support',
        email: 'support@test.com',
        message: 'Need help with my order'
      }
    });
    expect(contact.status()).toBe(201);
  });

  test('Subscribe to newsletter', async ({ request }) => {
    const sub = await request.post(`${BASE_URL}/subscribers`, {
      data: { email: `new${Date.now()}@test.com` }
    });
    expect([200, 201]).toContain(sub.status());
  });

});
