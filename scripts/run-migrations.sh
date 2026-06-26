#!/bin/bash

# Database Migration Execution Script
# Runs all foundation schema migrations in correct order

set -e

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}  Foundation Schema Migration${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""

# Check if database URL is provided
if [ -z "$DATABASE_URL" ]; then
    echo -e "${RED}Error: DATABASE_URL environment variable not set${NC}"
    echo "Usage: DATABASE_URL='postgresql://...' ./scripts/run-migrations.sh"
    exit 1
fi

echo -e "${YELLOW}Database URL:${NC} ${DATABASE_URL%%@*}@***"
echo ""

# Confirm before proceeding
read -p "This will apply migrations to the database. Continue? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Migration cancelled."
    exit 0
fi

echo ""
echo -e "${BLUE}Running migrations...${NC}"
echo ""

# Function to run a migration
run_migration() {
    local file=$1
    local name=$(basename "$file" .sql)

    echo -n "  [$name] "

    if psql "$DATABASE_URL" -f "$file" > /tmp/migration.log 2>&1; then
        echo -e "${GREEN}✓ SUCCESS${NC}"
        return 0
    else
        echo -e "${RED}✗ FAILED${NC}"
        echo ""
        echo -e "${RED}Error details:${NC}"
        cat /tmp/migration.log
        return 1
    fi
}

# Change to repo root
cd "$(dirname "$0")/.."

# Run migrations in order
MIGRATION_DIR="supabase/migrations"

run_migration "$MIGRATION_DIR/001_enable_extensions.sql" || exit 1
run_migration "$MIGRATION_DIR/002_create_user_profiles.sql" || exit 1
run_migration "$MIGRATION_DIR/003_create_categories.sql" || exit 1
run_migration "$MIGRATION_DIR/004_create_brands.sql" || exit 1
run_migration "$MIGRATION_DIR/005_create_audit_logs.sql" || exit 1
run_migration "$MIGRATION_DIR/006_enable_rls_policies.sql" || exit 1

# Ask about seeding
echo ""
read -p "Seed sample data? (y/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    run_migration "$MIGRATION_DIR/007_seed_initial_data.sql" || exit 1
fi

echo ""
echo -e "${BLUE}Running validation...${NC}"
echo ""

# Run validation
if psql "$DATABASE_URL" -f "$MIGRATION_DIR/validate_migration.sql" 2>&1 | tee /tmp/validation.log; then
    echo ""
    echo -e "${GREEN}================================================${NC}"
    echo -e "${GREEN}  Migration Completed Successfully${NC}"
    echo -e "${GREEN}================================================${NC}"
    exit 0
else
    echo ""
    echo -e "${YELLOW}================================================${NC}"
    echo -e "${YELLOW}  Migration Completed with Warnings${NC}"
    echo -e "${YELLOW}================================================${NC}"
    echo "Check validation output above for details."
    exit 0
fi
