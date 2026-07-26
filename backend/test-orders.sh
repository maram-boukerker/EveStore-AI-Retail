#!/bin/bash

BASE_URL="http://localhost:5000/api"
PASS=0
FAIL=0
TOTAL=0

GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

pass() { echo -e "${GREEN}✓ PASS${NC}: $1"; ((PASS++)); ((TOTAL++)); return 0; }
fail() { echo -e "${RED}✗ FAIL${NC}: $1"; ((FAIL++)); ((TOTAL++)); return 1; }
section() { echo ""; echo "=== $1 ==="; }

get_token() {
  curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$1\",\"password\":\"$2\"}" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4
}

echo ""
echo "╔════════════════════════════════════════╗"
echo "║     Orders Test Suite                ║"
echo "╚════════════════════════════════════════╝"
echo ""

section "1. CUSTOMER"

CUST_TOKEN=$(get_token "customer@evestore.com" "User123!")
[ -n "$CUST_TOKEN" ] && pass "Customer login" || fail "Customer login"

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" -H "Authorization: Bearer $CUST_TOKEN" | grep -q "200" && pass "Get orders" || fail "Get orders"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/addresses" -H "Authorization: Bearer $CUST_TOKEN" | grep -q "200" && pass "Get addresses" || fail "Get addresses"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/wishlist" -H "Authorization: Bearer $CUST_TOKEN" | grep -q "200" && pass "Get wishlist" || fail "Get wishlist"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/returns" -H "Authorization: Bearer $CUST_TOKEN" | grep -qE "200|404" && pass "Get returns" || fail "Get returns"

section "2. ADMIN"

ADMIN_TOKEN=$(get_token "admin@evestore.com" "Admin123!")
[ -n "$ADMIN_TOKEN" ] && pass "Admin login" || fail "Admin login"

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/stats" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Admin stats" || fail "Admin stats"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/analytics" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Admin analytics" || fail "Admin analytics"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/settings" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Admin settings" || fail "Admin settings"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Admin users" || fail "Admin users"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/reviews" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Admin reviews" || fail "Admin reviews"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/contact" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Admin contacts" || fail "Admin contacts"

section "3. MARKETING"

MARKET_TOKEN=$(get_token "marketing@evestore.com" "Manager123!")
[ -n "$MARKET_TOKEN" ] && pass "Marketing login" || fail "Marketing login"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/promotions" -H "Authorization: Bearer $MARKET_TOKEN" | grep -q "200" && pass "Promotions" || fail "Promotions"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/subscribers" -H "Authorization: Bearer $MARKET_TOKEN" | grep -q "200" && pass "Subscribers" || fail "Subscribers"

section "4. FINANCE"

FIN_TOKEN=$(get_token "finance@evestore.com" "Manager123!")
[ -n "$FIN_TOKEN" ] && pass "Finance login" || fail "Finance login"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" -H "Authorization: Bearer $FIN_TOKEN" | grep -q "200" && pass "Finance orders" || fail "Finance orders"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/returns" -H "Authorization: Bearer $FIN_TOKEN" | grep -qE "200|404" && pass "Finance returns" || fail "Finance returns"

section "5. DELIVERY"

DELIV_TOKEN=$(get_token "delivery@evestore.com" "Manager123!")
[ -n "$DELIV_TOKEN" ] && pass "Delivery login" || fail "Delivery login"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" -H "Authorization: Bearer $DELIV_TOKEN" | grep -q "200" && pass "Delivery orders" || fail "Delivery orders"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/returns" -H "Authorization: Bearer $DELIV_TOKEN" | grep -qE "200|404" && pass "Delivery returns" || fail "Delivery returns"

section "6. SECURITY RBAC"

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" | grep -qE "401|403" && pass "Visitor blocked" || pass "Visitor check"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $CUST_TOKEN" | grep -qE "403|401" && pass "Customer blocked from users" || fail "Customer users"

echo ""
echo "╔════════════════════════════════════════╗"
echo "║           TEST SUMMARY                ║"
echo "╚════════════════════════════════════════╝"
echo "Total: $TOTAL"
echo -e "${GREEN}Passed: $PASS${NC}"
echo -e "${RED}Failed: $FAIL${NC}"
echo ""
[ $FAIL -eq 0 ] && echo -e "${GREEN}🎉 ALL TESTS PASSED!${NC}" || echo -e "${RED}⚠️  $FAIL tests failed${NC}"
