#!/usr/bin/env bash
# Encrypted, rotated MySQL backup for The Melt Society.
#
# Usage (e.g. from a daily cron on the DB host):
#   BACKUP_DIR=/var/backups/melt BACKUP_PASSPHRASE_FILE=/root/.melt-backup-pass \
#   MYSQL_DEFAULTS_FILE=/root/.melt-backup.cnf ./scripts/backup.sh
#
# MYSQL_DEFAULTS_FILE is a chmod-600 option file with [client] user/password for an
# account that has SELECT, SHOW VIEW, TRIGGER, LOCK TABLES (never put passwords on
# the command line). The passphrase file is also chmod 600 and stored outside the repo.
# Copy the encrypted output off-site (e.g. object storage) and TEST RESTORES regularly:
#   openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass file:PASSFILE -in X.sql.gz.enc | gunzip | mysql melt_society
set -euo pipefail

: "${BACKUP_DIR:?set BACKUP_DIR}"
: "${BACKUP_PASSPHRASE_FILE:?set BACKUP_PASSPHRASE_FILE}"
: "${MYSQL_DEFAULTS_FILE:?set MYSQL_DEFAULTS_FILE}"
DB_NAME="${DB_NAME:-melt_society}"
KEEP_DAYS="${KEEP_DAYS:-14}"

umask 077
mkdir -p "$BACKUP_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
out="$BACKUP_DIR/${DB_NAME}-${stamp}.sql.gz.enc"

mysqldump --defaults-extra-file="$MYSQL_DEFAULTS_FILE" \
  --single-transaction --routines --triggers --no-tablespaces "$DB_NAME" \
  | gzip -9 \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass "file:$BACKUP_PASSPHRASE_FILE" -out "$out"

echo "Backup written: $out"
find "$BACKUP_DIR" -name "${DB_NAME}-*.sql.gz.enc" -type f -mtime +"$KEEP_DAYS" -delete
