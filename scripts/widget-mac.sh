#!/usr/bin/env bash
# Gắn widget "Vườn cây" vào app đã đóng gói rồi ký lại: bash scripts/widget-mac.sh "<đường dẫn .app>"
# Cần Xcode và chứng chỉ "Apple Development" (miễn phí với Apple ID). Thiếu thì thoát mã 3, app vẫn cài bình thường.
set -euo pipefail
cd "$(dirname "$0")/.."
APP="$1"
SOURCE="src/tools/garden/widget-mac"
BUILD="$PWD/out/widget"

skip() { echo "Bỏ qua widget Vườn cây: $1" >&2; exit 3; }
xcodebuild -version >/dev/null 2>&1 || skip "chưa có Xcode (cài từ App Store rồi mở một lần)."

# Chứng chỉ bị Apple thu hồi vẫn nằm trong danh sách "hợp lệ" của Keychain, nhưng app ký bằng nó
# bị macOS coi là mã độc và ném vào Thùng rác. Phải hỏi lại Apple rồi mới dùng.
CERT="$(mktemp)"
trap 'rm -f "$CERT"' EXIT
IDENTITY=""
for candidate in $(security find-identity -v -p codesigning | awk '/"Apple Development:/ { print $2 }'); do
  security find-certificate -a -c "Apple Development" -Z -p |
    awk -v id="$candidate" '/^SHA-1 hash:/ { found = ($3 == id) } found && /BEGIN/ { on = 1 } on { print } /END/ { on = 0 }' >"$CERT"
  result="$(security verify-cert -c "$CERT" -p codeSign -R ocsp 2>&1 || true)"
  [[ "$result" == *CERT_REVOKED* ]] || { IDENTITY="$candidate"; break; }
done
[ -n "$IDENTITY" ] || skip "không có chứng chỉ Apple Development dùng được (chưa có hoặc đã bị thu hồi). Tạo ở Xcode → Settings → Accounts → Manage Certificates; đã tạo rồi thì cài thêm https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer"
TEAM="$(openssl x509 -in "$CERT" -noout -subject -nameopt sep_multiline | sed -n 's/^ *OU=//p')"
[ -n "$TEAM" ] || skip "không đọc được mã nhóm trong chứng chỉ."
GROUP="$TEAM.local.my-tools"

rm -rf "$BUILD"
xcodebuild -quiet -project "$SOURCE/GardenWidget.xcodeproj" -target GardenWidget -configuration Release \
  SYMROOT="$BUILD/sym" OBJROOT="$BUILD/obj" build >"$BUILD.log" 2>&1 || { tail -20 "$BUILD.log" >&2; exit 1; }
APPEX="$BUILD/sym/Release/GardenWidget.appex"
npx electron "$SOURCE/render-art.cjs" "$APPEX/Contents/Resources"
plutil -replace GardenAppGroup -string "$GROUP" "$APPEX/Contents/Info.plist"

# Widget bắt buộc chạy trong hộp cát; app và widget cùng nhóm để dùng chung một thư mục.
entitlements() {
  local file="$BUILD/$1.entitlements"
  plutil -create xml1 "$file"
  [ "$1" = widget ] && plutil -insert 'com\.apple\.security\.app-sandbox' -bool true "$file"
  plutil -insert 'com\.apple\.security\.application-groups' -json "[\"$GROUP\"]" "$file"
  echo "$file"
}
sign() { codesign --force --timestamp=none --sign "$IDENTITY" "$@"; }

# Ký toàn bộ app trước, rồi mới thêm phần của widget và ký lại lớp ngoài với quyền riêng.
sign --deep "$APP"
mkdir -p "$APP/Contents/PlugIns"
cp -R "$APPEX" "$APP/Contents/PlugIns/"
# Module nạp vào app để bảo widget vẽ lại (Node-API nên không phụ thuộc phiên bản Electron).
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
echo "Đã gắn widget Vườn cây (nhóm $GROUP)."
