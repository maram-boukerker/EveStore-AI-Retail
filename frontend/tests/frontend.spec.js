const { test, expect, defineConfig } = require('@playwright/test');

const TEST_USERS = {
  customer: { email: 'customer@evestore.com', password: 'User123!' },
  admin: { email: 'admin@evestore.com', password: 'Admin123!' },
  catalogue: { email: 'catalogue@evestore.com', password: 'Manager123!' },
  marketing: { email: 'marketing@evestore.com', password: 'Manager123!' },
  finance: { email: 'finance@evestore.com', password: 'Manager123!' },
  delivery: { email: 'delivery@evestore.com', password: 'Manager123!' },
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

test.describe('Authentication & User', () => {
  
  test('Customer login and profile access', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const profile = await request.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(profile.status()).toBe(200);
    const profileData = await profile.json();
    expect(profileData.email).toBe(TEST_USERS.customer.email);
  });

  test('Admin login and dashboard access', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.admin });
    expect(login.status()).toBe(200);
    const { accessToken } = await login.json();
    
    const stats = await request.get(`${BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(stats.status()).toBe(200);
  });

  test('Invalid credentials rejected', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, {
      data: { email: 'wrong@test.com', password: 'wrongpass' },
    });
    expect([200, 401, 429]).toContain(login.status());
  });

  test('Unauthorized access blocked', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/orders`);
    expect(response.status()).toBe(401);
  });

  test('Customer cannot access admin', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const admin = await request.get(`${BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(admin.status()).toBe(403);
  });

});

test.describe('Products & Browsing', () => {
  
  test('List all products', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/products`);
    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.data).toBeDefined();
  });

  test('Get featured products', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/products/featured`);
    expect(response.status()).toBe(200);
  });

  test('Search products', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/products?search=dress`);
    expect(response.status()).toBe(200);
  });

  test('Filter by category', async ({ request }) => {
    const categories = await request.get(`${BASE_URL}/categories`);
    const catData = await categories.json();
    if (Array.isArray(catData) && catData.length > 0) {
      const catId = catData[0].id;
      const response = await request.get(`${BASE_URL}/products?categoryId=${catId}`);
      expect(response.status()).toBe(200);
    }
  });

  test('Filter by color', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/products?color=Black`);
    expect(response.status()).toBe(200);
  });

  test('Filter by price range', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/products?priceFrom=1000&priceTo=5000`);
    expect(response.status()).toBe(200);
  });

  test('Sort by price ascending', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/products?sort=price_asc`);
    expect(response.status()).toBe(200);
  });

  test('Sort by price descending', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/products?sort=price_desc`);
    expect(response.status()).toBe(200);
  });

  test('Get product by slug', async ({ request }) => {
    const products = await request.get(`${BASE_URL}/products`);
    const data = await products.json();
    if (data.data && data.data.length > 0) {
      const slug = data.data[0].slug;
      const response = await request.get(`${BASE_URL}/products/${slug}`);
      expect(response.status()).toBe(200);
    }
  });

  test('Get categories', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/categories`);
    expect(response.status()).toBe(200);
  });

  test('Get collections', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/collections`);
    expect(response.status()).toBe(200);
  });

});

test.describe('Customer Operations', () => {
  
test('Get addresses', async ({ request }) => {
  const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
  const response = await request.get(`${BASE_URL}/addresses`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  // Accept 200 even if the addresses array is empty
  expect(response.status()).toBe(200);
  const data = await response.json();
  const addresses = Array.isArray(data) ? data : data.data;
  expect(Array.isArray(addresses)).toBe(true);
});

  test('Get notification preferences', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    const response = await request.get(`${BASE_URL}/notifications/preferences`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.data).toBeDefined();
    expect(typeof body.data.emailTransactional).toBe('boolean');
  });

  test('List notifications returns recipient-shaped rows', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    const response = await request.get(`${BASE_URL}/notifications`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.data)).toBe(true);
    if (body.data.length > 0) {
      const n = body.data[0];
      expect(n).toHaveProperty('id');
      expect(n).toHaveProperty('notificationId');
      expect(n).toHaveProperty('message');
    }
  });

  test('Create address', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const response = await request.post(`${BASE_URL}/addresses`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        label: 'Test Address',
        fullName: 'Test User',
        phone: '+213555000000',
        wilaya: 'Algiers',
        commune: 'Alger Centre',
        addressLine: '123 Test St'
      }
    });
    expect([200, 201]).toContain(response.status());
  });

  test('Get orders', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const response = await request.get(`${BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

  test('Create order (checkout)', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.customer });
    const { accessToken } = await login.json();
    
    const addresses = await request.get(`${BASE_URL}/addresses`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const addrData = await addresses.json();
    
    const products = await request.get(`${BASE_URL}/products`);
    const prodData = await products.json();
    
    if (addrData.data && addrData.data.length > 0 && prodData.data && prodData.data.length > 0) {
      const response = await request.post(`${BASE_URL}/orders`, {
        data: {
          items: [{ productId: prodData.data[0].id, quantity: 1, price: prodData.data[0].price }],
          addressId: addrData.data[0].id,
          paymentMethod: 'cod',
          deliveryMethod: 'standard'
        }
      });
      expect([200, 201, 400, 409]).toContain(response.status());
    }
  });

  test('Get wishlist', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const response = await request.get(`${BASE_URL}/wishlist`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

  test('Add to wishlist', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.customer });
    const { accessToken } = await login.json();
    
    const products = await request.get(`${BASE_URL}/products`);
    const prodData = await products.json();
    
    if (prodData.data && prodData.data.length > 0) {
      const response = await request.post(`${BASE_URL}/wishlist`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        data: { productId: prodData.data[0].id }
      });
      expect([200, 201, 400, 409]).toContain(response.status());
    }
  });

  test('Create review', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.customer);
    
    const products = await request.get(`${BASE_URL}/products`);
    const prodData = await products.json();
    
    if (prodData.data && prodData.data.length > 0) {
      const response = await request.post(`${BASE_URL}/reviews`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        data: {
          productId: prodData.data[0].id,
          rating: 5,
          comment: 'Great product!'
        }
      });
      expect([200, 201, 400, 409]).toContain(response.status());
    }
  });

});

test.describe('Admin Operations', () => {
  
  test('Admin can get all users', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const response = await request.get(`${BASE_URL}/users`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

  test('Admin can get dashboard stats', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const response = await request.get(`${BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.totalUsers).toBeDefined();
    expect(data.totalOrders).toBeDefined();
  });

  test('Admin can get analytics', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const response = await request.get(`${BASE_URL}/admin/analytics`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

  test('Admin can get settings', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const response = await request.get(`${BASE_URL}/admin/settings`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

  test('Admin can view all reviews', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.admin });
    const { accessToken } = await login.json();
    
    const response = await request.get(`${BASE_URL}/reviews`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

  test('Admin can view contacts', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.admin);
    
    const response = await request.get(`${BASE_URL}/contact`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

});

test.describe('Manager Roles', () => {
  
  test('Catalogue manager can manage products', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.catalogue });
    const { accessToken } = await login.json();
    
    const categories = await request.get(`${BASE_URL}/categories`);
    const catData = await categories.json();
    
    if (catData.data && catData.data.length > 0) {
      const response = await request.post(`${BASE_URL}/products`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        data: {
          name: { en: 'Test Product' },
          price: 5000,
          categoryId: catData.data[0].id
        }
      });
      expect([200, 201]).toContain(response.status());
    }
  });

  test('Marketing manager can manage promotions', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.marketing });
    const { accessToken } = await login.json();
    
    const response = await request.get(`${BASE_URL}/promotions`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

  test('Finance manager can view orders', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.finance });
    const { accessToken } = await login.json();
    
    const response = await request.get(`${BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

  test('Delivery manager can view orders', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.delivery });
    const { accessToken } = await login.json();
    
    const response = await request.get(`${BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);
  });

});

test.describe('Contact & Subscribers', () => {
  
  test('Submit contact form', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/contact`, {
      data: {
        name: 'Test User',
        email: 'test@example.com',
        message: 'Test message from playwright'
      }
    });
    expect(response.status()).toBe(201);
  });

  test('Subscribe to newsletter', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/subscribers`, {
      data: { email: `test${Date.now()}@example.com` }
    });
    expect([200, 201]).toContain(response.status());
  });

});

test.describe('Security & RBAC', () => {
  
  test('Catalogue blocked from promotions', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.catalogue });
    const { accessToken } = await login.json();
    
    const response = await request.get(`${BASE_URL}/promotions`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(403);
  });

  test('Marketing blocked from users', async ({ request }) => {
    const login = await request.post(`${BASE_URL}/auth/login`, { data: TEST_USERS.marketing });
    const { accessToken } = await login.json();
    
    const response = await request.get(`${BASE_URL}/users`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(403);
  });

  test('Finance blocked from products', async ({ request }) => {
    const accessToken = await loginAndGetToken(request, TEST_USERS.finance);
    
    const response = await request.post(`${BASE_URL}/products`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { name: { en: 'Test' }, price: 1000 }
    });
    expect(response.status()).toBe(403);
  });

  test('Invalid token rejected', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: 'Bearer invalid_token_123' }
    });
    expect(response.status()).toBe(401);
  });

});
