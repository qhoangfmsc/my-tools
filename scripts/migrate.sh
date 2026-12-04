#!/usr/bin/env bash
# Tạo hoặc nâng cấp cơ sở dữ liệu SQLite trong thư mục dữ liệu của app. Chạy lại bao nhiêu lần cũng được.
set -euo pipefail
cd "$(dirname "$0")/.."
DATA="${APP_USER_DATA:-$HOME/Library/Application Support/my-tools}"
mkdir -p "$DATA"
DATABASE_URL="file:$DATA/my-tools.db" npx prisma migrate deploy
