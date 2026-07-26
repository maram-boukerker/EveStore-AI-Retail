#!/bin/bash

BASE_URL="http://localhost:5000/api"
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "=========================================="
echo "   EveStore API Test Suite"
echo "=========================================="

# Colors helper
pass() { echo -e "${GREEN}✓ PASS${NC}: $1"; }
fail() { echo -e "${RED}✗ FAIL${NC}: $1"; }
info() { echo -e "${YELLOW}→${NC} $1"; }

# Get tokens helper
get_token() {
  local email=$1
  local password=$2
  curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$email\",\"password\":\"$password\"}" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4
}

# ==========================================
# VISITOR TESTS
# ==========================================
echo ""
echo "=========================================="
echo "  VISITOR TESTS (Unauthenticated)"
echo "=========================================="

info "Testing: Get all products"
result=$(curl -s "$BASE_URL/products")
if echo "$result" | grep -q '"data"'; then
  pass "Get products"
else
  fail "Get products"
fi

info "Testing: Get featured products"
result=$(curl -s "$BASE_URL/products/featured")
if echo "$result" | grep -q '"data"'; then
  pass "Get featured products"
else
  fail "Get featured products"
fi

info "Testing: Get categories"
result=$(curl -s "$BASE_URL/categories")
if echo "$result" | grep -q '"data"'; then
  pass "Get categories"
else
  fail "Get categories"
fi

info "Testing: Get collections"
result=$(curl -s "$BASE_URL/collections")
if echo "$result" | grep -q '"data"'; then
  pass "Get collections"
else
  fail "Get collections"
fi

info "Testing: Search products"
result=$(curl -s "$BASE_URL/products?search=dress")
if echo "$result" | grep -q '"data"'; then
  pass "Search products"
else
  fail "Search products"
fi

info "Testing: Submit contact form"
result=$(curl -s -X POST "$BASE_URL/contact" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Visitor","email":"visitor@test.com","message":"Hello"}')
if echo "$result" | grep -q '"id"'; then
  pass "Submit contact form"
else
  fail "Submit contact form"
fi

# ==========================================
# CUSTOMER TESTS
# ==========================================
echo ""
echo "=========================================="
echo "  CUSTOMER TESTS"
echo "=========================================="

CUSTOMER_TOKEN=$(get_token "customer@evestore.com" "User123!")
info "Customer token obtained"

if [ -z "$CUSTOMER_TOKEN" ]; then
  fail "Customer login"
else
  pass "Customer login"
fi

info "Testing: Get current user"
result=$(curl -s "$BASE_URL/auth/me" -H "Authorization: Bearer $CUSTOMER_TOKEN")
if echo "$result" | grep -q '"email"'; then
  pass "Get current user"
else
  fail "Get current user"
fi

info "Testing: Get addresses"
result=$(curl -s "$BASE_URL/addresses" -H "Authorization: Bearer $CUSTOMER_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get addresses"
else
  fail "Get addresses"
fi

info "Testing: Get wishlist"
result=$(curl -s "$BASE_URL/wishlist" -H "Authorization: Bearer $CUSTOMER_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get wishlist"
else
  fail "Get wishlist"
fi

info "Testing: Get orders"
result=$(curl -s "$BASE_URL/orders" -H "Authorization: Bearer $CUSTOMER_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get orders"
else
  fail "Get orders"
fi

info "Testing: Create review"
result=$(curl -s -X POST "$BASE_URL/reviews" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"productId":"6fb66126-7558-49c1-a9d2-6b6e637e044c","rating":5,"title":"Great!","comment":"Amazing product"}')
if echo "$result" | grep -q '"id"'; then
  pass "Create review"
else
  fail "Create review"
fi

# ==========================================
# ADMIN TESTS
# ==========================================
echo ""
echo "=========================================="
echo "  ADMIN TESTS"
echo "=========================================="

ADMIN_TOKEN=$(get_token "admin@evestore.com" "Admin123!")
info "Admin token obtained"

if [ -z "$ADMIN_TOKEN" ]; then
  fail "Admin login"
else
  pass "Admin login"
fi

info "Testing: Get admin stats"
result=$(curl -s "$BASE_URL/admin/stats" -H "Authorization: Bearer $ADMIN_TOKEN")
if echo "$result" | grep -q '"totalUsers"'; then
  pass "Get admin stats"
else
  fail "Get admin stats"
fi

info "Testing: Get all users"
result=$(curl -s "$BASE_URL/users" -H "Authorization: Bearer $ADMIN_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get all users"
else
  fail "Get all users"
fi

info "Testing: Get all orders"
result=$(curl -s "$BASE_URL/orders" -H "Authorization: Bearer $ADMIN_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get all orders"
else
  fail "Get all orders"
fi

info "Testing: Get all reviews"
result=$(curl -s "$BASE_URL/reviews" -H "Authorization: Bearer $ADMIN_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get all reviews"
else
  fail "Get all reviews"
fi

info "Testing: Get audit logs"
result=$(curl -s "$BASE_URL/admin/audit-logs" -H "Authorization: Bearer $ADMIN_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get audit logs"
else
  fail "Get audit logs"
fi

info "Testing: Get admin settings"
result=$(curl -s "$BASE_URL/admin/settings" -H "Authorization: Bearer $ADMIN_TOKEN")
if echo "$result" | grep -q '"storeName"'; then
  pass "Get admin settings"
else
  fail "Get admin settings"
fi

# ==========================================
# CATALOGUE MANAGER TESTS
# ==========================================
echo ""
echo "=========================================="
echo "  CATALOGUE MANAGER TESTS"
echo "=========================================="

CATALOGUE_TOKEN=$(get_token "catalogue@evestore.com" "Manager123!")

info "Testing: Create product"
result=$(curl -s -X POST "$BASE_URL/products" \
  -H "Authorization: Bearer $CATALOGUE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":{"en":"Test Product"},"slug":"test-product","price":5000,"categoryId":"037e69c0-c543-4641-b912-c83051a74b20","colors":["Red"],"sizes":["M"],"stock":10}')
if echo "$result" | grep -q '"id"'; then
  pass "Create product"
else
  fail "Create product"
fi

info "Testing: Create category"
result=$(curl -s -X POST "$BASE_URL/categories" \
  -H "Authorization: Bearer $CATALOGUE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":{"en":"Test Category"},"slug":"test-category"}')
if echo "$result" | grep -q '"id"'; then
  pass "Create category"
else
  fail "Create category"
fi

info "Testing: Create collection"
result=$(curl -s -X POST "$BASE_URL/collections" \
  -H "Authorization: Bearer $CATALOGUE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":{"en":"Test Collection"},"slug":"test-collection","isActive":true}')
if echo "$result" | grep -q '"id"'; then
  pass "Create collection"
else
  fail "Create collection"
fi

# ==========================================
# MARKETING MANAGER TESTS
# ==========================================
echo ""
echo "=========================================="
echo "  MARKETING MANAGER TESTS"
echo "=========================================="

MARKETING_TOKEN=$(get_token "marketing@evestore.com" "Manager123!")

info "Testing: Get promotions"
result=$(curl -s "$BASE_URL/promotions" -H "Authorization: Bearer $MARKETING_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get promotions"
else
  fail "Get promotions"
fi

info "Testing: Create promotion"
result=$(curl -s -X POST "$BASE_URL/promotions" \
  -H "Authorization: Bearer $MARKETING_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"code":"TESTPROMO","type":"percentage","value":10,"isActive":true}')
if echo "$result" | grep -q '"id"'; then
  pass "Create promotion"
else
  fail "Create promotion"
fi

info "Testing: Get subscribers"
result=$(curl -s "$BASE_URL/subscribers" -H "Authorization: Bearer $MARKETING_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get subscribers"
else
  fail "Get subscribers"
fi

# ==========================================
# FINANCE MANAGER TESTS
# ==========================================
echo ""
echo "=========================================="
echo "  FINANCE MANAGER TESTS"
echo "=========================================="

FINANCE_TOKEN=$(get_token "finance@evestore.com" "Manager123!")

info "Testing: Get all orders (finance view)"
result=$(curl -s "$BASE_URL/orders" -H "Authorization: Bearer $FINANCE_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get all orders"
else
  fail "Get all orders"
fi

info "Testing: Get returns"
result=$(curl -s "$BASE_URL/returns" -H "Authorization: Bearer $FINANCE_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get returns"
else
  fail "Get returns"
fi

# ==========================================
# DELIVERY MANAGER TESTS
# ==========================================
echo ""
echo "=========================================="
echo "  DELIVERY MANAGER TESTS"
echo "=========================================="

DELIVERY_TOKEN=$(get_token "delivery@evestore.com" "Manager123!")

info "Testing: Get all orders (delivery view)"
result=$(curl -s "$BASE_URL/orders" -H "Authorization: Bearer $DELIVERY_TOKEN")
if echo "$result" | grep -q '"data"'; then
  pass "Get all orders"
else
  fail "Get all orders"
fi

# ==========================================
# ROLE-BASED ACCESS CONTROL TESTS
# ==========================================
echo ""
echo "=========================================="
echo "  RBAC TESTS"
echo "=========================================="

info "Testing: Customer accessing admin stats (should fail)"
result=$(curl -s "$BASE_URL/admin/stats" -H "Authorization: Bearer $CUSTOMER_TOKEN")
if echo "$result" | grep -q '"error"'; then
  pass "Customer blocked from admin"
else
  fail "Customer should be blocked"
fi

info "Testing: Catalogue manager accessing promotions (should fail)"
result=$(curl -s "$BASE_URL/promotions" -H "Authorization: Bearer $CATALOGUE_TOKEN")
if echo "$result" | grep -q '"error"' || echo "$result" | grep -q '403'; then
  pass "Catalogue manager blocked from promotions"
else
  fail "Catalogue manager should be blocked"
fi

info "Testing: Marketing manager accessing users (should fail)"
result=$(curl -s "$BASE_URL/users" -H "Authorization: Bearer $MARKETING_TOKEN")
if echo "$result" | grep -q '"error"' || echo "$result" | grep -q '403'; then
  pass "Marketing manager blocked from users"
else
  fail "Marketing manager should be blocked"
fi

# ==========================================
# SUMMARY
# ==========================================
echo ""
echo "=========================================="
echo "  TEST COMPLETE"
echo "=========================================="
echo ""
echo "All tests completed. Check results above."
echo ""
echo "Test Users:"
echo "  Admin:        admin@evestore.com / Admin123!"
echo "  Customer:     customer@evestore.com / User123!"
echo "  Catalogue:    catalogue@evestore.com / Manager123!"
echo "  Finance:      finance@evestore.com / Manager123!"
echo "  Marketing:    marketing@evestore.com / Manager123!"
echo "  Delivery:     delivery@evestore.com / Manager123!"
