#!/bin/bash
# Production Environment Setup Script
# Sets up production Supabase environment with all migrations

set -e

echo "🚀 Setting up Production Environment..."

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check prerequisites
if [ ! -f ".env.production" ]; then
  echo -e "${RED}❌ .env.production not found${NC}"
  echo "Copy infrastructure/environments/production.env.example to .env.production"
  exit 1
fi

source .env.production

# Confirmation prompt
echo -e "${YELLOW}⚠️  This will set up the PRODUCTION environment${NC}"
echo "Project: $SUPABASE_PROJECT_ID"
read -p "Are you sure you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
  echo "Setup cancelled"
  exit 0
fi

echo ""
echo "=== Step 1: Running Migrations ==="

# Run migrations in order
echo "Applying database migrations..."
supabase db push --db-url "$SUPABASE_DB_URL"

echo -e "${GREEN}✅ Migrations applied${NC}"

echo ""
echo "=== Step 2: Verifying RLS ==="

# Verify RLS is enabled
psql "$SUPABASE_DB_URL" -c "
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('products', 'orders', 'user_profiles')
AND rowsecurity = false;
"

echo -e "${GREEN}✅ RLS verification complete${NC}"

echo ""
echo "=== Step 3: Creating Storage Buckets ==="

# Buckets are created via migration
echo -e "${GREEN}✅ Storage buckets configured${NC}"

echo ""
echo "=== Step 4: Deploying Edge Functions ==="

echo "Deploying edge functions..."
supabase functions deploy

echo -e "${GREEN}✅ Edge functions deployed${NC}"

echo ""
echo "=== Step 5: Final Validation ==="

# Run validation script
./scripts/validation/validate-rls.sh

echo ""
echo -e "${GREEN}✅ Production setup complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Configure DNS to point to production domain"
echo "2. Set up monitoring dashboards"
echo "3. Configure alert notifications"
echo "4. Test critical user flows"
echo "5. Schedule backup verification"
