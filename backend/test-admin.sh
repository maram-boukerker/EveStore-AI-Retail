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
echo "║     Admin Test Suite                ║"
echo "╚════════════════════════════════════════╝"
echo ""

section "1. ADMIN DASHBOARD"

ADMIN_TOKEN=$(get_token "admin@evestore.com" "Admin123!")
[ -n "$ADMIN_TOKEN" ] && pass "Admin login" || fail "Admin login"

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/stats" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Stats" || fail "Stats"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/analytics" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Analytics" || fail "Analytics"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/settings" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Settings" || fail "Settings"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/audit-logs" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Audit logs" || fail "Audit"

section "2. REVIEWS"

CUST_TOKEN=$(get_token "customer@evestore.com" "User123!")
PROD_ID=$(curl -s "$BASE_URL/products" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/reviews/product/$PROD_ID" | grep -qE "200|404" && pass "Product reviews" || fail "Product reviews"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/reviews" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "All reviews" || fail "All reviews"

section "3. MARKETING"

MARKET_TOKEN=$(get_token "marketing@evestore.com" "Manager123!")
[ -n "$MARKET_TOKEN" ] && pass "Marketing login" || fail "Marketing login"

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/promotions" -H "Authorization: Bearer $MARKET_TOKEN" | grep -q "200" && pass "Promotions" || fail "Promotions"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/subscribers" -H "Authorization: Bearer $MARKET_TOKEN" | grep -q "200" && pass "Subscribers" || fail "Subscribers"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products/featured" | grep -q "200" && pass "Featured products" || fail "Featured"

section "4. RBAC SECURITY"

CAT_TOKEN=$(get_token "catalogue@evestore.com" "Manager123!")
FIN_TOKEN=$(get_token "finance@evestore.com" "Manager123!")
DELIV_TOKEN=$(get_token "delivery@evestore.com" "Manager123!")

curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $CAT_TOKEN" | grep -qE "403|401" && pass "Catalogue blocked from users" || fail "Cat users"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $MARKET_TOKEN" | grep -qE "403|401" && pass "Marketing blocked from users" || fail "Mkt users"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $FIN_TOKEN" | grep -qE "403|401" && pass "Finance blocked from users" || fail "Fin users"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $DELIV_TOKEN" | grep -qE "403|401" && pass "Delivery blocked from users" || fail "Del users"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/promotions" -H "Authorization: Bearer $CAT_TOKEN" | grep -qE "403|401" && pass "Catalogue blocked from promos" || fail "Cat promos"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/analytics" -H "Authorization: Bearer $CAT_TOKEN" | grep -qE "403|401" && pass "Catalogue blocked from analytics" || fail "Cat analytics"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin/analytics" -H "Authorization: Bearer $DELIV_TOKEN" | grep -qE "403|401" && pass "Delivery blocked from analytics" || fail "Del analytics"

section "5. CONTACT"

curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/contact" -H "Content-Type: application/json" -d '{"name":"Test","email":"test@test.com","message":"Test"}' | grep -qE "201|200" && pass "Contact form" || fail "Contact"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/contact" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -q "200" && pass "Admin contact" || fail "Admin contact"

section "6. SUBSCRIBERS"

resp=$(curl -s -w "%{http_code}" -X POST "$BASE_URL/subscribers" -H "Content-Type: application/json" -d '{"email":"testsub@test.com"}')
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
