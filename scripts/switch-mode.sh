#!/usr/bin/env bash
# Switches Our World between the installed app ("user") and the source running live ("dev"), once the running copy has quit.
# Usage: switch-mode.sh <user|dev> <pid of the running copy>
set -euo pipefail
cd "$(dirname "$0")/.."
MODE="$1"
PID="$2"
TARGET="/Applications/Our World.app"

# Both copies share one data folder and one single-instance lock, so the old copy must be gone first.
for _ in $(seq 60); do kill -0 "$PID" 2>/dev/null || break; sleep 0.5; done
if kill -0 "$PID" 2>/dev/null; then echo "The running copy did not quit"; exit 1; fi
sleep 1

if [ "$MODE" = user ]; then
  echo "Opening $TARGET"
  open "$TARGET"
  exit 0
fi

echo "Starting dev mode"
npx prisma generate
bash scripts/migrate.sh
exec npx electron-vite dev
