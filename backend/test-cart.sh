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
echo "║         Cart Test Suite              ║"
echo "╚════════════════════════════════════════╝"
echo ""

section "1. SECURITY"

status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/cart")
[ "$status" = "401" ] || [ "$status" = "403" ] && pass "Guest blocked from cart" || fail "Guest blocked" "$status"

section "2. CUSTOMER OPERATIONS"

CUST_TOKEN=$(get_token "customer@evestore.com" "User123!")
[ -n "$CUST_TOKEN" ] && pass "Customer login" || fail "Customer login" "no token"

PROD_ID=$(curl -s "$BASE_URL/products" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

status=$(curl -s -o /dev/null -w "%{http_code}" -X GET "$BASE_URL/cart" -H "Authorization: Bearer $CUST_TOKEN")
[ "$status" = "200" ] && pass "Get cart" || fail "Get cart" "$status"

if [ -n "$PROD_ID" ]; then
  status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/cart/items" -H "Authorization: Bearer $CUST_TOKEN" -H "Content-Type: application/json" -d "{\"productId\":\"$PROD_ID\",\"quantity\":2,\"size\":\"M\"}")
  [ "$status" = "201" ] || [ "$status" = "200" ] && pass "Add item to cart" || fail "Add item" "$status"

  CART_RESP=$(curl -s -X GET "$BASE_URL/cart" -H "Authorization: Bearer $CUST_TOKEN")
  CART_ITEM_ID=$(echo "$CART_RESP" | grep -oP '"items":\s*\[.*?\]' | grep -oP '"id":"[^"]+"' | head -1 | cut -d'"' -f4)

  if [ -n "$CART_ITEM_ID" ]; then
    status=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$BASE_URL/cart/items/$CART_ITEM_ID" -H "Authorization: Bearer $CUST_TOKEN" -H "Content-Type: application/json" -d '{"quantity":3}')
    [ "$status" = "200" ] && pass "Update item quantity" || fail "Update quantity" "$status"

    status=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE_URL/cart/items/$CART_ITEM_ID" -H "Authorization: Bearer $CUST_TOKEN")
    [ "$status" = "200" ] && pass "Remove item from cart" || fail "Remove item" "$status"
  fi

  curl -s -X POST "$BASE_URL/cart/items" -H "Authorization: Bearer $CUST_TOKEN" -H "Content-Type: application/json" -d "{\"productId\":\"$PROD_ID\",\"quantity\":1,\"size\":\"M\"}" > /dev/null
  curl -s -X POST "$BASE_URL/cart/items" -H "Authorization: Bearer $CUST_TOKEN" -H "Content-Type: application/json" -d "{\"productId\":\"$PROD_ID\",\"quantity\":1,\"size\":\"L\"}" > /dev/null

  status=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE_URL/cart" -H "Authorization: Bearer $CUST_TOKEN")
  [ "$status" = "200" ] && pass "Clear cart" || fail "Clear cart" "$status"
fi

section "3. STOCK VALIDATION"

curl -s -X POST "$BASE_URL/cart/items" -H "Authorization: Bearer $CUST_TOKEN" -H "Content-Type: application/json" -d "{\"productId\":\"$PROD_ID\",\"quantity\":9999,\"size\":\"M\"}" | grep -q "Insufficient stock" && pass "Stock validation" || fail "Stock validation" "no check"

section "4. CART MERGE (guest to customer)"

CAT_TOKEN=$(get_token "catalogue@evestore.com" "Manager123!")
CAT_PROD_ID=$(curl -s "$BASE_URL/products" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$CAT_PROD_ID" ]; then
  status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/cart/items" -H "Authorization: Bearer $CAT_TOKEN" -H "Content-Type: application/json" -d "{\"productId\":\"$CAT_PROD_ID\",\"quantity\":1,\"size\":\"S\"}")
  [ "$status" = "201" ] || [ "$status" = "200" ] && pass "Cart for catalogue manager" || fail "Cart for catalogue" "$status"
fi

echo ""
echo "╔════════════════════════════════════════╗"
echo "║           TEST SUMMARY                ║"
echo "╚════════════════════════════════════════╝"
echo "Total: $TOTAL"
echo -e "${GREEN}Passed: $PASS${NC}"
echo -e "${RED}Failed: $FAIL${NC}"
echo ""
[ $FAIL -eq 0 ] && echo -e "${GREEN}🎉 ALL TESTS PASSED!${NC}" || echo -e "${RED}⚠️  $FAIL tests failed${NC}"
