#!/bin/bash
# Database Backup Script
# Creates a full backup of the Supabase database

set -e

echo "💾 Creating database backup..."

# Load environment
source .env.production 2>/dev/null || source .env.staging

# Backup configuration
BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup-$TIMESTAMP.sql"
BACKUP_COMPRESSED="$BACKUP_DIR/backup-$TIMESTAMP.sql.gz"

# Create backup directory
mkdir -p $BACKUP_DIR

echo "Backup file: $BACKUP_FILE"

# Create backup using pg_dump
echo "Running pg_dump..."
PGPASSWORD=$SUPABASE_DB_PASSWORD pg_dump \
  -h db.${SUPABASE_PROJECT_ID}.supabase.co \
  -U postgres \
  -d postgres \
  --clean \
  --if-exists \
  --verbose \
  --no-owner \
  --no-acl \
  > $BACKUP_FILE

# Compress backup
echo "Compressing backup..."
gzip $BACKUP_FILE

echo "✅ Backup created successfully"
echo "File: $BACKUP_COMPRESSED"
echo "Size: $(du -h $BACKUP_COMPRESSED | cut -f1)"

# Keep only last 7 backups
echo "Cleaning old backups..."
ls -t $BACKUP_DIR/backup-*.sql.gz | tail -n +8 | xargs -r rm

echo "✅ Backup complete"
