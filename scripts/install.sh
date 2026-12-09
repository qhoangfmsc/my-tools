#!/usr/bin/env bash
# Packages, installs into /Applications and opens it. Run again whenever you want to update the app.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME="Our Globe"
BUILT="dist/mac-arm64/$NAME.app"
TARGET="/Applications/$NAME.app"
DATA="$HOME/Library/Application Support/my-tools"
MODELS="$DATA/models"

[ -d node_modules ] || { echo "Not set up yet. Run 'npm run setup' first."; exit 1; }

# If the dependencies changed, reinstall before building.
if [ package-lock.json -nt node_modules/.package-lock.json ]; then npm install --no-audit --no-fund; fi
npx prisma generate
npm run db:migrate

IDENTITY="$(bash scripts/signing.sh)"
npm run package
codesign --force --deep --timestamp=none --sign "$IDENTITY" "$BUILT"
# A machine with Xcode and an Apple certificate also gets the widget attached (re-signed with that certificate); otherwise skip it.
bash scripts/widget-mac.sh "$BUILT" || [ $? -eq 3 ]
codesign --verify --deep "$BUILT"

# The app uses the models in the data folder, independent of the project folder.
mkdir -p "$MODELS"
for file in resources/whisper/models/*.{bin,onnx}; do
  # cp -c: an APFS clone, costs no extra space.
  [ -s "$MODELS/$(basename "$file")" ] || cp -c "$file" "$MODELS/" 2>/dev/null || cp "$file" "$MODELS/"
done

# Also matches when the app was opened with arguments.
# -a: when updating from inside the app, the app is the script's parent process; pgrep skips ancestors by default.
APP_PATTERN="/$NAME\.app/Contents/MacOS/$NAME( |\$)"
running() { pgrep -a -f "$APP_PATTERN" >/dev/null; }
wait_gone() { for _ in $(seq 20); do running || return 0; sleep 0.5; done; ! running; }
if running; then
  echo "Closing the running copy…"
  osascript -e 'tell application id "local.my-tools" to quit' || true
  wait_gone || { pkill -a -TERM -f "$APP_PATTERN" || true; wait_gone; } ||
    { echo "The app did not quit. Quit it from the menu bar icon and run again."; exit 1; }
fi

# macOS ties permissions to the signature. If the signature differs from the old copy (the first switch to a fixed certificate)
# clear this app's old permissions, so System Settings shows the truth and macOS asks again.
requirement() { codesign -d -r- "$1" 2>/dev/null | sed -n 's/^.*designated => //p'; }
if [ ! -d "$TARGET" ] || [ "$(requirement "$TARGET")" != "$(requirement "$BUILT")" ]; then
  for service in ScreenCapture AudioCapture Microphone; do
    tccutil reset "$service" local.my-tools >/dev/null || true
  done
  echo "The app signature changed: on the first recording, allow the microphone and system audio permissions again."
fi

rm -rf "$TARGET"
# Move it over so the machine has only one copy, avoiding macOS mixing up permissions between two copies.
mv "$BUILT" "$TARGET"
open "$TARGET"
# Tell macOS there is a new widget.
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$TARGET" || true
echo "Installed: $TARGET"
