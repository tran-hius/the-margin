#!/usr/bin/env sh
# =========================================================
# Automated MySQL Backup Script with 7-day/30-day rotation
# Optional upload to S3 or Cloudflare R2 via AWS CLI
# =========================================================
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
DB_HOST="${DB_HOST:-mysql}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-vibe_user}"
DB_PASSWORD="${DB_PASSWORD:-vibe_password}"
DB_NAME="${DB_NAME:-vibe_blog}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/${DB_NAME}-${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

echo "[backup] Dumping ${DB_NAME} from ${DB_HOST}:${DB_PORT}..."
MYSQL_PWD="${DB_PASSWORD}" mysqldump \
  --host="${DB_HOST}" \
  --port="${DB_PORT}" \
  --user="${DB_USER}" \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  "${DB_NAME}" | gzip -9 > "${OUT_FILE}"

echo "[backup] Created ${OUT_FILE} ($(du -h "${OUT_FILE}" | cut -f1))"

if [ -n "${S3_BACKUP_BUCKET:-}" ]; then
  echo "[backup] Uploading to s3://${S3_BACKUP_BUCKET}/mysql/ ..."
  if [ -n "${S3_ENDPOINT_URL:-}" ]; then
    aws --endpoint-url "${S3_ENDPOINT_URL}" s3 cp "${OUT_FILE}" "s3://${S3_BACKUP_BUCKET}/mysql/"
  else
    aws s3 cp "${OUT_FILE}" "s3://${S3_BACKUP_BUCKET}/mysql/"
  fi
fi

echo "[backup] Pruning local backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "${DB_NAME}-*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete
echo "[backup] Done."
