#!/bin/sh
# Ripristino da backup cifrato. Uso: scripts/ripristino.sh <file.dump.age> <file-chiave-privata-age>
# ATTENZIONE: sostituisce il contenuto del database indicato da DATABASE_URL.
set -eu
: "${DATABASE_URL:?serve DATABASE_URL}"
FILE="${1:?indica il file di backup}"
CHIAVE="${2:?indica il file con la chiave privata age}"
age -d -i "$CHIAVE" "$FILE" | pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL"
echo "Database ripristinato. Riapplico le cancellazioni avvenute dopo il backup..."
node "$(dirname "$0")/riapplica-cancellazioni.js"
node "$(dirname "$0")/migra.js"
