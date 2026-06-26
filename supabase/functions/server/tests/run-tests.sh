#!/bin/bash

# Test Runner for Supabase Edge Functions
# Runs all unit tests with coverage reporting

set -e

echo "================================================"
echo "  Foundation Modules Unit Test Suite"
echo "================================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

PASSED=0
FAILED=0

# Function to run a test file
run_test() {
    local test_file=$1
    local test_name=$(basename "$test_file" .test.ts)

    echo -n "Running ${test_name}... "

    if deno test --allow-env --allow-net "$test_file" > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PASS${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗ FAIL${NC}"
        ((FAILED++))
        # Run again to show errors
        deno test --allow-env --allow-net "$test_file"
    fi
}

# Change to server directory
cd "$(dirname "$0")/.."

echo -e "${BLUE}Authentication Tests${NC}"
run_test "tests/auth.service.test.ts"

echo ""
echo -e "${BLUE}Categories Tests${NC}"
run_test "tests/categories.service.test.ts"

echo ""
echo -e "${BLUE}Brands Tests${NC}"
run_test "tests/brands.service.test.ts"

echo ""
echo -e "${BLUE}Rate Limiting Tests${NC}"
run_test "tests/rate-limit.middleware.test.ts"

# Summary
echo ""
echo "================================================"
echo "  Test Results"
echo "================================================"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}✗ Some tests failed!${NC}"
    exit 1
fi
