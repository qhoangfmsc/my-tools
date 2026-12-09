#!/usr/bin/env bash
# Creates or upgrades the SQLite database in the app's data folder. Safe to run any number of times.
set -euo pipefail
cd "$(dirname "$0")/.."
DATA="${APP_USER_DATA:-$HOME/Library/Application Support/my-tools}"
mkdir -p "$DATA"
DATABASE_URL="file:$DATA/my-tools.db" npx prisma migrate deploy
