#!/usr/bin/env bash
# Attaches the Garden widget to the packaged app then re-signs it: bash scripts/widget-mac.sh "<path to .app>"
# Needs Xcode and an "Apple Development" certificate (free with an Apple ID). If missing, exits with code 3 and the app still installs normally.
set -euo pipefail
cd "$(dirname "$0")/.."
APP="$1"
SOURCE="src/tools/garden/widget-mac"
BUILD="$PWD/out/widget"

skip() { echo "Skipping the Garden widget: $1" >&2; exit 3; }
xcodebuild -version >/dev/null 2>&1 || skip "Xcode is not installed (install it from the App Store and open it once)."

# A certificate revoked by Apple still sits in the Keychain "valid" list, but an app signed with it
# is treated by macOS as malware and thrown into the Trash. Ask Apple again before using it.
CERT="$(mktemp)"
trap 'rm -f "$CERT"' EXIT
IDENTITY=""
for candidate in $(security find-identity -v -p codesigning | awk '/"Apple Development:/ { print $2 }'); do
  security find-certificate -a -c "Apple Development" -Z -p |
    awk -v id="$candidate" '/^SHA-1 hash:/ { found = ($3 == id) } found && /BEGIN/ { on = 1 } on { print } /END/ { on = 0 }' >"$CERT"
  result="$(security verify-cert -c "$CERT" -p codeSign -R ocsp 2>&1 || true)"
  [[ "$result" == *CERT_REVOKED* ]] || { IDENTITY="$candidate"; break; }
done
[ -n "$IDENTITY" ] || skip "no usable Apple Development certificate (missing or revoked). Create one in Xcode → Settings → Accounts → Manage Certificates; if already created, also install https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer"
TEAM="$(openssl x509 -in "$CERT" -noout -subject -nameopt sep_multiline | sed -n 's/^ *OU=//p')"
[ -n "$TEAM" ] || skip "cannot read the team id in the certificate."
GROUP="$TEAM.local.my-tools"

rm -rf "$BUILD"
xcodebuild -quiet -project "$SOURCE/GardenWidget.xcodeproj" -target GardenWidget -configuration Release \
  SYMROOT="$BUILD/sym" OBJROOT="$BUILD/obj" build >"$BUILD.log" 2>&1 || { tail -20 "$BUILD.log" >&2; exit 1; }
APPEX="$BUILD/sym/Release/GardenWidget.appex"
npx electron "$SOURCE/render-art.cjs" "$APPEX/Contents/Resources"
plutil -replace GardenAppGroup -string "$GROUP" "$APPEX/Contents/Info.plist"

# The widget must run in a sandbox; the app and the widget share a team so they can share one folder.
entitlements() {
  local file="$BUILD/$1.entitlements"
  plutil -create xml1 "$file"
  [ "$1" = widget ] && plutil -insert 'com\.apple\.security\.app-sandbox' -bool true "$file"
  plutil -insert 'com\.apple\.security\.application-groups' -json "[\"$GROUP\"]" "$file"
  echo "$file"
}
sign() { codesign --force --timestamp=none --sign "$IDENTITY" "$@"; }

# Sign the whole app first, then add the widget's part and re-sign the outer layer with its own entitlements.
sign --deep "$APP"
mkdir -p "$APP/Contents/PlugIns"
cp -R "$APPEX" "$APP/Contents/PlugIns/"
# A module loaded into the app to tell the widget to redraw (Node-API, so independent of the Electron version).
MODULE="$APP/Contents/Resources/garden-widget.node"
NODE_HEADERS="$(node -p 'require("path").resolve(process.execPath, "../../include/node")')"
xcrun clang -c -O2 -arch "$(uname -m)" -mmacosx-version-min=14.0 -I "$NODE_HEADERS" "$SOURCE/addon.c" -o "$BUILD/addon.o"
xcrun swiftc -O -target "$(uname -m)-apple-macos14.0" -emit-library "$SOURCE/reload.swift" "$BUILD/addon.o" \
  -Xlinker -undefined -Xlinker dynamic_lookup -o "$MODULE"
printf '{"group":"%s"}' "$GROUP" >"$APP/Contents/Resources/widget.json"
sign "$MODULE"
sign --entitlements "$(entitlements widget)" "$APP/Contents/PlugIns/GardenWidget.appex"
sign --entitlements "$(entitlements app)" "$APP"
codesign --verify --deep "$APP"
echo "Garden widget attached (team $GROUP)."
