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
fail() { echo -e "${RED}✗ FAIL${NC}: $1 - $2"; ((FAIL++)); ((TOTAL++)); return 1; }
section() { echo ""; echo "=== $1 ==="; }

get_token() {
  curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$1\",\"password\":\"$2\"}" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4
}

echo ""
echo "╔════════════════════════════════════════╗"
echo "║     Products Test Suite             ║"
echo "╚════════════════════════════════════════╝"
echo ""

section "1. VISITOR"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products")
[ "$status" = "200" ] && pass "GET /products" || fail "GET /products" "$status"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products/featured")
[ "$status" = "200" ] && pass "GET /products/featured" || fail "GET /featured" "$status"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/categories")
[ "$status" = "200" ] && pass "GET /categories" || fail "GET /categories" "$status"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/collections")
[ "$status" = "200" ] && pass "GET /collections" || fail "GET /collections" "$status"

section "2. SEARCH & FILTERS"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products?search=dress")
[ "$status" = "200" ] && pass "Search" || fail "Search" "$status"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products?color=Black")
[ "$status" = "200" ] && pass "Color filter" || fail "Color" "$status"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products?priceFrom=1000&priceTo=5000")
[ "$status" = "200" ] && pass "Price filter" || fail "Price" "$status"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products?sort=price_asc")
[ "$status" = "200" ] && pass "Sort asc" || fail "Sort asc" "$status"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products?sort=price_desc")
[ "$status" = "200" ] && pass "Sort desc" || fail "Sort desc" "$status"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/products?page=1&limit=2")
[ "$status" = "200" ] && pass "Pagination" || fail "Pagination" "$status"

section "3. CATALOGUE CRUD"

CAT_TOKEN=$(get_token "catalogue@evestore.com" "Manager123!")
[ -n "$CAT_TOKEN" ] && pass "Catalogue login" || fail "Catalogue login" "no token"

CAT_ID=$(curl -s "$BASE_URL/categories" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
CAT_NAME="TestCat_$$"

if [ -n "$CAT_ID" ]; then
  status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/categories" -H "Authorization: Bearer $CAT_TOKEN" -H "Content-Type: application/json" -d "{\"name\":{\"en\":\"$CAT_NAME\"},\"slug\":\"$CAT_NAME\"}")
  [ "$status" = "201" ] || [ "$status" = "200" ] && pass "Create category" || fail "Create cat" "$status"

  status=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$BASE_URL/categories/$CAT_ID" -H "Authorization: Bearer $CAT_TOKEN" -H "Content-Type: application/json" -d "{\"name\":{\"en\":\"Updated\"}}")
  [ "$status" = "200" ] && pass "Update category" || fail "Update cat" "$status"
fi

COLL_NAME="TestColl_$$"
status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/collections" -H "Authorization: Bearer $CAT_TOKEN" -H "Content-Type: application/json" -d "{\"name\":{\"en\":\"$COLL_NAME\"},\"slug\":\"$COLL_NAME\"}")
[ "$status" = "201" ] || [ "$status" = "200" ] && pass "Create collection" || fail "Create coll" "$status"

if [ -n "$CAT_ID" ]; then
  status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/products" -H "Authorization: Bearer $CAT_TOKEN" -H "Content-Type: application/json" -d "{\"name\":{\"en\":\"Test\"},\"price\":5000,\"categoryId\":\"$CAT_ID\"}")
  [ "$status" = "201" ] || [ "$status" = "200" ] && pass "Create product" || fail "Create prod" "$status"
fi

section "4. SECURITY"

status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/products" -H "Content-Type: application/json" -d '{"name":{"en":"X"}}')
[ "$status" = "401" ] || [ "$status" = "403" ] && pass "No auth blocked" || fail "Security" "$status"

CUST_TOKEN=$(get_token "customer@evestore.com" "User123!")
status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/products" -H "Authorization: Bearer $CUST_TOKEN" -H "Content-Type: application/json" -d '{"name":{"en":"X"}}')
[ "$status" = "403" ] && pass "Customer blocked" || fail "Customer RBAC" "$status"

echo ""
echo "╔════════════════════════════════════════╗"
echo "║           TEST SUMMARY                ║"
echo "╚════════════════════════════════════════╝"
echo "Total: $TOTAL"
echo -e "${GREEN}Passed: $PASS${NC}"
echo -e "${RED}Failed: $FAIL${NC}"
echo ""
[ $FAIL -eq 0 ] && echo -e "${GREEN}🎉 ALL TESTS PASSED!${NC}" || echo -e "${RED}⚠️  $FAIL tests failed${NC}"
