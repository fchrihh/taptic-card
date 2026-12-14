#!/usr/bin/env bash
# ==============================================================================
# TapTic Auto-Backup Script (Database MariaDB + Foto public/uploads + .env)
# Pasang di aaPanel -> Cron -> Add Task -> Shell Script (Harian jam 03:00):
#   bash /www/wwwroot/taptic.my.id/scripts/backup-taptic.sh
# ==============================================================================
set -euo pipefail

APP_DIR="/www/wwwroot/taptic.my.id"
BACKUP_ROOT="/www/backup/taptic"
RETENTION_DAYS=14
STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="$BACKUP_ROOT/$STAMP"

mkdir -p "$DEST"

# 1. Load DATABASE_URL from .env
if [ -f "$APP_DIR/.env" ]; then
  DB_URL=$(grep -E '^DATABASE_URL=' "$APP_DIR/.env" | head -n1 | cut -d'=' -f2- | tr -d '"' | tr -d "'")
  # Parse mysql://user:pass@host:port/dbname
  DB_NO_PROTO="${DB_URL#mysql://}"
  DB_CREDS="${DB_NO_PROTO%@*}"
  DB_HOST_AND_NAME="${DB_NO_PROTO#*@}"
  DB_USER="${DB_CREDS%%:*}"
  DB_PASS="${DB_CREDS#*:}"
  DB_HOST_PORT="${DB_HOST_AND_NAME%%/*}"
  DB_NAME_RAW="${DB_HOST_AND_NAME#*/}"
  DB_NAME="${DB_NAME_RAW%%\?*}"
  DB_HOST="${DB_HOST_PORT%%:*}"
  DB_PORT="${DB_HOST_PORT#*:}"
  [ "$DB_PORT" = "$DB_HOST_PORT" ] && DB_PORT="3306"

  echo "[TapTic Backup] Dumping database $DB_NAME..."
  MYSQL_PWD="$DB_PASS" mysqldump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" \
    --single-transaction --quick "$DB_NAME" | gzip > "$DEST/db-$DB_NAME.sql.gz"

  cp "$APP_DIR/.env" "$DEST/.env.bak"
  chmod 600 "$DEST/.env.bak"
fi

# 2. Archive public/uploads (merchant logos, menus, QRIS)
if [ -d "$APP_DIR/public/uploads" ]; then
  echo "[TapTic Backup] Archiving public/uploads..."
  tar -czf "$DEST/uploads.tar.gz" -C "$APP_DIR/public" uploads
fi

# 3. Cleanup backups older than RETENTION_DAYS
find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime +"$RETENTION_DAYS" -exec rm -rf {} +

echo "[TapTic Backup] Selesai! Tersimpan di: $DEST"
