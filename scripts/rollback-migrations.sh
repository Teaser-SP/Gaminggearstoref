#!/bin/bash

# Database Migration Rollback Script
# Rolls back foundation schema migrations in reverse order

set -e

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${RED}================================================${NC}"
echo -e "${RED}  Foundation Schema Rollback${NC}"
echo -e "${RED}================================================${NC}"
echo ""

# Check if database URL is provided
if [ -z "$DATABASE_URL" ]; then
    echo -e "${RED}Error: DATABASE_URL environment variable not set${NC}"
    echo "Usage: DATABASE_URL='postgresql://...' ./scripts/rollback-migrations.sh"
    exit 1
fi

echo -e "${YELLOW}Database URL:${NC} ${DATABASE_URL%%@*}@***"
echo ""

# WARNING
echo -e "${RED}WARNING: This will DESTROY all data in the following tables:${NC}"
echo "  - user_profiles"
echo "  - categories"
echo "  - brands"
echo "  - audit_logs"
echo ""
echo -e "${RED}This action CANNOT be undone!${NC}"
echo ""

# Confirm before proceeding
read -p "Are you ABSOLUTELY SURE you want to rollback? (type 'yes' to confirm): " -r
if [[ ! $REPLY == "yes" ]]; then
    echo "Rollback cancelled."
    exit 0
fi

echo ""
echo -e "${BLUE}Running rollback...${NC}"
echo ""

# Function to run a rollback
run_rollback() {
    local file=$1
    local name=$(basename "$file" .sql)

    echo -n "  [$name] "

    if psql "$DATABASE_URL" -f "$file" > /tmp/rollback.log 2>&1; then
        echo -e "${GREEN}✓ SUCCESS${NC}"
        return 0
    else
        echo -e "${RED}✗ FAILED${NC}"
        echo ""
        echo -e "${RED}Error details:${NC}"
        cat /tmp/rollback.log
        return 1
    fi
}

# Change to repo root
cd "$(dirname "$0")/.."

# Run rollbacks in REVERSE order
ROLLBACK_DIR="supabase/migrations/rollback"

run_rollback "$ROLLBACK_DIR/007_rollback_seed_data.sql" || echo "Seed data may not exist"
run_rollback "$ROLLBACK_DIR/006_rollback_rls_policies.sql" || exit 1
run_rollback "$ROLLBACK_DIR/005_rollback_audit_logs.sql" || exit 1
run_rollback "$ROLLBACK_DIR/004_rollback_brands.sql" || exit 1
run_rollback "$ROLLBACK_DIR/003_rollback_categories.sql" || exit 1
run_rollback "$ROLLBACK_DIR/002_rollback_user_profiles.sql" || exit 1

# Ask about extensions
echo ""
read -p "Rollback extensions? (NOT RECOMMENDED) (y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    run_rollback "$ROLLBACK_DIR/001_rollback_extensions.sql"
fi

echo ""
echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}  Rollback Completed${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo "Database has been rolled back to pre-migration state."
echo "KV store table remains untouched."
