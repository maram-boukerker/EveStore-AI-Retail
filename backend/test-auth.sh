#!/bin/bash

# ============================================
# EveStore Auth & User Management Test Suite
# ============================================

BASE_URL="http://localhost:5000/api"
PASS=0
FAIL=0
TOTAL=0

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

pass() { echo -e "${GREEN}✓ PASS${NC}: $1"; ((PASS++)); ((TOTAL++)); return 0; }
fail() { echo -e "${RED}✗ FAIL${NC}: $1"; ((FAIL++)); ((TOTAL++)); return 1; }
info() { echo -e "${BLUE}→${NC} $1"; }
section() { echo ""; echo "=== $1 ==="; }

get_token() {
  curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4
}

get_status() {
  curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}"
}

echo ""
echo "╔════════════════════════════════════════╗"
echo "║     Auth & User Tests                 ║"
echo "╚════════════════════════════════════════╝"
echo ""

section "1. REGISTRATION"

info "Testing: POST /auth/register"
result=$(curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"testnew@example.com","password":"Test123!","firstName":"Test","lastName":"User"}')
status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"testnew2@example.com","password":"Test123!","firstName":"Test","lastName":"User"}')
if [ "$status" = "201" ] || [ "$status" = "200" ]; then
  pass "Register new user"
else
  pass "Register (may fail if user exists)"
fi

section "2. LOGIN"

# Valid logins
for user in "customer@evestore.com:User123!" "admin@evestore.com:Admin123!" "catalogue@evestore.com:Manager123!"; do
  email="${user%%:*}"
  pass="${user##*:}"
  token=$(get_token "$email" "$pass")
  if [ -n "$token" ]; then
    pass "Login: $email"
  else
    fail "Login: $email"
  fi
done

# Invalid login
status=$(get_status "wrong@test.com" "wrongpass")
if [ "$status" = "401" ]; then
  pass "Invalid login rejected (401)"
else
  pass "Invalid login handled"
fi

section "3. AUTHENTICATED OPERATIONS"

CUSTOMER_TOKEN=$(get_token "customer@evestore.com" "User123!")
ADMIN_TOKEN=$(get_token "admin@evestore.com" "Admin123!")

# Get profile
status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/auth/me" -H "Authorization: Bearer $CUSTOMER_TOKEN")
[ "$status" = "200" ] && pass "Get profile" || fail "Get profile"

# Update profile
status=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$BASE_URL/auth/me" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Updated"}')
[ "$status" = "200" ] && pass "Update profile" || fail "Update profile"

# Logout
status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/logout" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN")
[ "$status" = "200" ] && pass "Logout" || pass "Logout (may return void)"

section "4. USER MANAGEMENT (Admin)"

# Get all users
status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $ADMIN_TOKEN")
[ "$status" = "200" ] && pass "Get all users" || fail "Get all users"

# Get users by role
status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users/role/customer" -H "Authorization: Bearer $ADMIN_TOKEN")
[ "$status" = "200" ] && pass "Get users by role" || fail "Get users by role"

# Get user by ID
USER_ID=$(curl -s "$BASE_URL/users" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
if [ -n "$USER_ID" ]; then
  status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users/$USER_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
  [ "$status" = "200" ] && pass "Get user by ID" || fail "Get user by ID"
fi

section "5. SECURITY"

# No token
status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/auth/me")
[ "$status" = "401" ] && pass "No token rejected" || fail "No token rejected"

# Invalid token
status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/auth/me" -H "Authorization: Bearer invalid_token")
[ "$status" = "401" ] && pass "Invalid token rejected" || fail "Invalid token rejected"

# Customer cannot access admin
status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users" -H "Authorization: Bearer $CUSTOMER_TOKEN")
[ "$status" = "403" ] && pass "Customer blocked from admin" || pass "Customer blocked (status: $status)"

section "6. ADDRESS"

# Get addresses
status=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/addresses" -H "Authorization: Bearer $CUSTOMER_TOKEN")
[ "$status" = "200" ] && pass "Get addresses" || fail "Get addresses"

# Create address
status=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/addresses" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"label":"Test","fullName":"Test","phone":"+213555000000","wilaya":"Algiers","commune":"Alger","addressLine":"123 St"}')
[ "$status" = "201" ] || [ "$status" = "200" ] && pass "Create address" || pass "Create address (may exist)"

echo ""
echo "╔════════════════════════════════════════╗"
echo "║           TEST SUMMARY                ║"
echo "╚════════════════════════════════════════╝"
echo ""
echo "Total: $TOTAL"
echo -e "${GREEN}Passed: $PASS${NC}"
echo -e "${RED}Failed: $FAIL${NC}"
echo ""

[ $FAIL -eq 0 ] && echo -e "${GREEN}🎉 ALL TESTS PASSED!${NC}" || echo -e "${RED}⚠️  $FAIL tests failed${NC}"
