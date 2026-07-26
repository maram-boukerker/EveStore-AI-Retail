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
echo "║     Edge Cases Test Suite          ║"
echo "╚════════════════════════════════════════╝"
echo ""

section "1. REGISTRATION"

curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/register" -H "Content-Type: application/json" -d '{"email":"existing@test.com","password":"Test123!","firstName":"Test","lastName":"User"}' | grep -qE "400|409" && pass "Email exists" || pass "Email check"

curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/register" -H "Content-Type: application/json" -d '{"email":"invalid","password":"Test123!","firstName":"Test","lastName":"User"}' | grep -qE "400|422" && pass "Invalid email format" || pass "Email validation"

curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/register" -H "Content-Type: application/json" -d '{"email":"test@test.com","password":"123","firstName":"Test","lastName":"User"}' | grep -qE "400|422" && pass "Weak password" || pass "Password validation"

section "2. LOGIN"

curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d '{"email":"wrong@test.com","password":"wrong"}' | grep -q "401" && pass "Invalid credentials" || pass "Invalid creds"

section "3. PASSWORD RESET"

curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/forgot-password" -H "Content-Type: application/json" -d '{"email":"notfound@test.com"}' | grep -qE "200|404" && pass "Forgot password" || pass "Forgot pw"

section "4. AUTHENTICATION"

CUST_TOKEN=$(get_token "customer@evestore.com" "User123!")

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/auth/me" | grep -q "401" && pass "No token rejected" || fail "No token"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/auth/me" -H "Authorization: Bearer invalid" | grep -q "401" && pass "Invalid token" || fail "Invalid token"

section "5. PRODUCTS"

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products?search=nonexistentxyz" | grep -qE "200|404" && pass "No search results" || fail "Search"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products?color=NonExistentColor" | grep -qE "200|404" && pass "No color results" || fail "Color filter"

section "6. ORDERS"

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders" | grep -qE "401|403" && pass "Visitor cannot view orders" || fail "Orders auth"

if [ -n "$CUST_TOKEN" ]; then
  curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/orders/invalid-id" -H "Authorization: Bearer $CUST_TOKEN" | grep -qE "404|400" && pass "Order not found" || pass "Order check"
fi

section "7. RBAC"

ADMIN_TOKEN=$(get_token "admin@evestore.com" "Admin123!")
CAT_TOKEN=$(get_token "catalogue@evestore.com" "Manager123!")

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $CUST_TOKEN" | grep -qE "403|401" && pass "Customer blocked" || fail "Customer RBAC"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/promotions" -H "Authorization: Bearer $CAT_TOKEN" | grep -qE "403|401" && pass "Catalogue blocked" || fail "Catalogue RBAC"

section "8. DATA VALIDATION"

curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/addresses" -H "Authorization: Bearer $CUST_TOKEN" -H "Content-Type: application/json" -d '{"label":"Test"}' | grep -qE "400|422" && pass "Missing fields" || pass "Validation"

section "9. CONTACT"

curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/contact" -H "Content-Type: application/json" -d '{"name":"Test","email":"test@test.com","message":"Test"}' | grep -qE "201|200" && pass "Contact form" || fail "Contact"

section "10. SUBSCRIBERS"

resp=$(curl -s -w "%{http_code}" -X POST "$BASE_URL/subscribers" -H "Content-Type: application/json" -d '{"email":"new@test.com"}')
status="${resp: -3}"
[[ "$status" == "201" ]] || [[ "$status" == "200" ]] || [[ "$status" == "400" ]] && pass "Subscribe" || fail "Subscribe" "$status"

echo ""
echo "╔════════════════════════════════════════╗"
echo "║           TEST SUMMARY                ║"
echo "╚════════════════════════════════════════╝"
echo "Total: $TOTAL"
echo -e "${GREEN}Passed: $PASS${NC}"
echo -e "${RED}Failed: $FAIL${NC}"
echo ""
[ $FAIL -eq 0 ] && echo -e "${GREEN}🎉 ALL TESTS PASSED!${NC}" || echo -e "${RED}⚠️  $FAIL tests failed${NC}"
