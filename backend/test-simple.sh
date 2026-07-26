#!/bin/bash
BASE_URL="http://localhost:5000/api"

echo "=== Auth Tests ==="

# Test 1: Products
echo -n "Products: "
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products" | grep -q "200" && echo "PASS" || echo "FAIL"

# Test 2: Categories  
echo -n "Categories: "
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/categories" | grep -q "200" && echo "PASS" || echo "FAIL"

# Test 3: Login customer
echo -n "Login customer: "
TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d '{"email":"customer@evestore.com","password":"User123!"}' | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
[ -n "$TOKEN" ] && echo "PASS" || echo "FAIL"

# Test 4: Get orders with token
echo -n "Get orders: "
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" -H "Authorization: Bearer $TOKEN" | grep -q "200" && echo "PASS" || echo "FAIL"

# Test 5: Get addresses
echo -n "Get addresses: "
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/addresses" -H "Authorization: Bearer $TOKEN" | grep -q "200" && echo "PASS" || echo "FAIL"

# Test 6: Admin login
echo -n "Login admin: "
ADMIN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d '{"email":"admin@evestore.com","password":"Admin123!"}' | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
[ -n "$ADMIN" ] && echo "PASS" || echo "FAIL"

# Test 7: Admin stats
echo -n "Admin stats: "
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/stats" -H "Authorization: Bearer $ADMIN" | grep -q "200" && echo "PASS" || echo "FAIL"

# Test 8: No token
echo -n "No token: "
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" | grep -q "401" && echo "PASS" || echo "FAIL"

# Test 9: Invalid token
echo -n "Invalid token: "
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" -H "Authorization: Bearer xyz" | grep -q "401" && echo "PASS" || echo "FAIL"

# Test 10: Visitor blocked
echo -n "Visitor blocked: "
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" | grep -q "401" && echo "PASS" || echo "FAIL"

echo ""
echo "=== Done ==="
