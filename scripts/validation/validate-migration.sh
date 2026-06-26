#!/bin/bash
# Pre-Migration Validation Script
# Validates data integrity before migration from KV to PostgreSQL

set -e

echo "📊 Starting Pre-Migration Validation..."

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Load environment
source .env.production 2>/dev/null || source .env.staging

VALIDATION_REPORT="migration-validation-$(date +%Y%m%d-%H%M%S).log"

echo "Validation Report: $VALIDATION_REPORT" | tee $VALIDATION_REPORT
echo "Timestamp: $(date)" | tee -a $VALIDATION_REPORT
echo "" | tee -a $VALIDATION_REPORT

# Function to count KV records by prefix
count_kv_records() {
  local prefix=$1
  echo "Counting KV records with prefix: $prefix"

  # This would use the actual KV store query
  # For now, placeholder
  local count=$(psql "$SUPABASE_DB_URL" -t -c "SELECT COUNT(*) FROM kv_store_0103b0b9 WHERE key LIKE '${prefix}%';" 2>&1)

  echo "$count"
}

# Function to validate JSON integrity
validate_json_integrity() {
  echo "Validating JSON integrity in KV store..."

  # Check for malformed JSON
  psql "$SUPABASE_DB_URL" -t -c "
    SELECT COUNT(*)
    FROM kv_store_0103b0b9
    WHERE NOT (value::text)::jsonb IS NOT NULL;
  " | tee -a $VALIDATION_REPORT
}

echo "=== KV Store Record Counts ===" | tee -a $VALIDATION_REPORT

PRODUCT_COUNT=$(count_kv_records "product:")
COUPON_COUNT=$(count_kv_records "coupon:")
PENDING_PRODUCT_COUNT=$(count_kv_records "pending-product:")
NOTIFICATION_COUNT=$(count_kv_records "notification:")

echo "Products: $PRODUCT_COUNT" | tee -a $VALIDATION_REPORT
echo "Coupons: $COUPON_COUNT" | tee -a $VALIDATION_REPORT
echo "Pending Products: $PENDING_PRODUCT_COUNT" | tee -a $VALIDATION_REPORT
echo "Notifications: $NOTIFICATION_COUNT" | tee -a $VALIDATION_REPORT

echo "" | tee -a $VALIDATION_REPORT
echo "=== JSON Integrity Check ===" | tee -a $VALIDATION_REPORT
validate_json_integrity

echo "" | tee -a $VALIDATION_REPORT
echo "=== Backup Verification ===" | tee -a $VALIDATION_REPORT

# Check if recent backup exists
BACKUP_AGE=$(find /tmp -name "backup-*.sql" -mmin -60 2>/dev/null | wc -l)

if [ $BACKUP_AGE -gt 0 ]; then
  echo -e "${GREEN}✅ Recent backup found (<1 hour old)${NC}" | tee -a $VALIDATION_REPORT
else
  echo -e "${RED}❌ No recent backup found - create backup before migration${NC}" | tee -a $VALIDATION_REPORT
  exit 1
fi

echo "" | tee -a $VALIDATION_REPORT
echo -e "${GREEN}✅ Pre-migration validation complete${NC}"
echo "Full report saved to: $VALIDATION_REPORT"
