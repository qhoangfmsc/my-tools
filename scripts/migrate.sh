#!/usr/bin/env bash
# Creates or upgrades the SQLite database in the app's data folder. Safe to run any number of times.
set -euo pipefail
cd "$(dirname "$0")/.."
DATA="${APP_USER_DATA:-$HOME/Library/Application Support/my-apps}"
DB="$DATA/my-apps.db"
# The app used to be called "my-tools". Until the renamed app starts and moves that data (core/main/database/former-data.ts),
# upgrade it where it is, so the copy still installed keeps finding it.
FORMER="$HOME/Library/Application Support/my-tools"
if [ -z "${APP_USER_DATA:-}" ] && [ ! -f "$DB" ] && [ -f "$FORMER/my-tools.db" ]; then
  DATA="$FORMER"
  DB="$FORMER/my-tools.db"
fi
mkdir -p "$DATA"
DATABASE_URL="file:$DB" npx prisma migrate deploy
