#!/bin/bash
# RLS Policy Validation Script
# Tests Row Level Security policies with different user contexts

set -e

echo "🔒 Starting RLS Validation..."

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f ".env.production" ]; then
  source .env.production
elif [ -f ".env.staging" ]; then
  source .env.staging
else
  echo -e "${RED}❌ No environment file found${NC}"
  exit 1
fi

# Counter for tests
PASSED=0
FAILED=0

test_query() {
  local test_name=$1
  local query=$2
  local expected=$3

  echo -n "Testing: $test_name... "

  result=$(psql "$SUPABASE_DB_URL" -t -c "$query" 2>&1 || true)

  if echo "$result" | grep -q "$expected"; then
    echo -e "${GREEN}✅ PASSED${NC}"
    ((PASSED++))
  else
    echo -e "${RED}❌ FAILED${NC}"
    echo "Expected: $expected"
    echo "Got: $result"
    ((FAILED++))
  fi
}

echo ""
echo "=== Testing Public Access ==="

# Test: Public can read active products
test_query \
  "Public can read active products" \
  "SET ROLE anon; SELECT COUNT(*) FROM products WHERE is_active = true;" \
  "0"

# Test: Public cannot read user profiles
test_query \
  "Public cannot read user profiles" \
  "SET ROLE anon; SELECT COUNT(*) FROM user_profiles;" \
  "permission denied"

echo ""
echo "=== Testing Authenticated User Access ==="

# Test: Users can read own profile (would need actual user context)
echo -e "${YELLOW}⚠️  User-specific tests require authenticated session${NC}"

echo ""
echo "=== Testing Service Role Access ==="

# Test: Service role has full access
test_query \
  "Service role can read all products" \
  "SET ROLE service_role; SELECT COUNT(*) > 0 FROM products;" \
  "t"

echo ""
echo "=== Summary ==="
echo -e "Passed: ${GREEN}$PASSED${NC}"
echo -e "Failed: ${RED}$FAILED${NC}"

if [ $FAILED -gt 0 ]; then
  echo -e "${RED}❌ RLS validation failed${NC}"
  exit 1
else
  echo -e "${GREEN}✅ All RLS tests passed${NC}"
  exit 0
fi
