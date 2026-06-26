#!/bin/bash

# Deployment Validation Script
# Run this to validate Supabase Edge Functions deployment

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ID="${SUPABASE_PROJECT_ID:-your-project-id}"
BASE_URL="https://${PROJECT_ID}.supabase.co/functions/v1/make-server-0103b0b9"

# Track results
PASSED=0
FAILED=0
WARNINGS=0

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Deployment Validation Test Suite${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo "Target: $BASE_URL"
echo ""

# Function to run a health check
run_check() {
    local name=$1
    local endpoint=$2
    local method=${3:-GET}
    local data=${4:-""}

    echo -n "Testing $name... "

    if [ "$method" == "POST" ] && [ -n "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data")
    else
        response=$(curl -s -w "\n%{http_code}" "$BASE_URL$endpoint")
    fi

    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)

    if [ "$http_code" == "200" ]; then
        status=$(echo "$body" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)

        if [ "$status" == "ok" ]; then
            echo -e "${GREEN}✓ PASS${NC}"
            ((PASSED++))
        elif [ "$status" == "warning" ]; then
            echo -e "${YELLOW}⚠ WARN${NC}"
            ((WARNINGS++))
            echo "  Details: $(echo "$body" | grep -o '"message":"[^"]*"' | cut -d'"' -f4)"
        else
            echo -e "${RED}✗ FAIL${NC}"
            ((FAILED++))
            echo "  Status: $status"
            echo "  Details: $(echo "$body" | grep -o '"message":"[^"]*"' | cut -d'"' -f4)"
        fi
    else
        echo -e "${RED}✗ FAIL (HTTP $http_code)${NC}"
        ((FAILED++))
    fi
}

# Run health checks
echo -e "${BLUE}Running Health Checks...${NC}"
echo ""

run_check "Basic Health" "/health"
run_check "Environment Variables" "/health/environment"
run_check "Module Imports" "/health/imports"
run_check "Database Connectivity" "/health/database"
run_check "Authentication System" "/health/auth-test" "POST" "{}"
run_check "RLS Policies" "/health/rls"
run_check "Audit Logging" "/health/audit"
run_check "Security Configuration" "/health/security"

echo ""
echo -e "${BLUE}Running Full Validation...${NC}"
echo ""

# Full validation
echo -n "Full Deployment Validation... "
response=$(curl -s "$BASE_URL/health/validate")
overall=$(echo "$response" | grep -o '"overall":"[^"]*"' | cut -d'"' -f4)

if [ "$overall" == "ok" ]; then
    echo -e "${GREEN}✓ PASS${NC}"
    ((PASSED++))
elif [ "$overall" == "warning" ]; then
    echo -e "${YELLOW}⚠ WARN${NC}"
    ((WARNINGS++))
else
    echo -e "${RED}✗ FAIL${NC}"
    ((FAILED++))
fi

summary=$(echo "$response" | grep -o '"summary":"[^"]*"' | cut -d'"' -f4)
echo "  Summary: $summary"

# Results
echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Test Results${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${GREEN}Passed:   $PASSED${NC}"
echo -e "${YELLOW}Warnings: $WARNINGS${NC}"
echo -e "${RED}Failed:   $FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✓ Deployment validation PASSED!${NC}"
    echo "All systems operational. Ready for production."
    exit 0
elif [ $FAILED -eq 0 ]; then
    echo -e "${YELLOW}⚠ Deployment validation passed with WARNINGS${NC}"
    echo "Review warnings before proceeding."
    exit 0
else
    echo -e "${RED}✗ Deployment validation FAILED!${NC}"
    echo "Fix critical issues before proceeding."
    exit 1
fi
