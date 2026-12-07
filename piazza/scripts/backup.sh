#!/bin/sh
# Backup cifrato del database della Piazza. Richiede pg_dump e age (https://age-encryption.org, open source).
# Variabili: DATABASE_URL, BACKUP_DIR, BACKUP_DESTINATARIO_AGE (chiave pubblica age), BACKUP_GIORNI (default 30).
set -eu
: "${DATABASE_URL:?serve DATABASE_URL}"
: "${BACKUP_DESTINATARIO_AGE:?serve la chiave pubblica age}"
BACKUP_DIR="${BACKUP_DIR:-./var/backup}"
BACKUP_GIORNI="${BACKUP_GIORNI:-30}"
mkdir -p "$BACKUP_DIR"
FILE="$BACKUP_DIR/piazza-$(date -u +%Y%m%dT%H%M%SZ).dump.age"
pg_dump --format=custom --no-owner "$DATABASE_URL" | age -r "$BACKUP_DESTINATARIO_AGE" > "$FILE"
echo "Backup scritto in $FILE"
# Gli account cancellati spariscono anche dai backup entro 30 giorni: i backup più vecchi si eliminano.
find "$BACKUP_DIR" -name 'piazza-*.dump.age' -mtime +"$BACKUP_GIORNI" -print -delete
