#!/usr/bin/env bash
# Đóng gói, cài vào /Applications rồi mở. Chạy lại mỗi khi muốn cập nhật app.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME="Our Globe"
# Tên trước đây: cần đóng và gỡ để máy không có hai bản cùng mã app.
OLD_NAMES=("Our World" "Clove Help" "My Tools")
BUILT="dist/mac-arm64/$NAME.app"
TARGET="/Applications/$NAME.app"
DATA="$HOME/Library/Application Support/my-tools"
MODELS="$DATA/models"

[ -d node_modules ] || { echo "Chưa thiết lập. Chạy 'npm run setup' trước."; exit 1; }

# Thư viện đổi thì cài lại trước khi build.
if [ package-lock.json -nt node_modules/.package-lock.json ]; then npm install --no-audit --no-fund; fi
npx prisma generate
npm run db:migrate

IDENTITY="$(bash scripts/signing.sh)"
npm run package
codesign --force --deep --timestamp=none --sign "$IDENTITY" "$BUILT"
codesign --verify --deep "$BUILT"

# App dùng model trong thư mục dữ liệu, không phụ thuộc thư mục dự án.
mkdir -p "$MODELS"
for file in resources/whisper/models/*.{bin,onnx}; do
  # cp -c: bản sao APFS, không tốn thêm dung lượng.
  [ -s "$MODELS/$(basename "$file")" ] || cp -c "$file" "$MODELS/" 2>/dev/null || cp "$file" "$MODELS/"
done

# Khớp cả khi app được mở kèm tham số.
# -a: khi cập nhật từ trong app, app là tiến trình cha của script; pgrep mặc định bỏ qua tổ tiên.
ALL_NAMES="$NAME$(printf '|%s' "${OLD_NAMES[@]}")"
APP_PATTERN="/($ALL_NAMES)\.app/Contents/MacOS/($ALL_NAMES)( |\$)"
running() { pgrep -a -f "$APP_PATTERN" >/dev/null; }
wait_gone() { for _ in $(seq 20); do running || return 0; sleep 0.5; done; ! running; }
if running; then
  echo "Đang đóng bản đang chạy…"
  osascript -e 'tell application id "local.my-tools" to quit' || true
  wait_gone || { pkill -a -TERM -f "$APP_PATTERN" || true; wait_gone; } ||
    { echo "App chưa thoát được. Thoát từ icon trên menu bar rồi chạy lại."; exit 1; }
fi

# macOS gắn quyền với chữ ký. Nếu chữ ký khác bản cũ (lần đầu chuyển sang chứng chỉ cố định)
# thì xóa quyền cũ của riêng app này, để System Settings hiện đúng và macOS hỏi lại.
requirement() { codesign -d -r- "$1" 2>/dev/null | sed -n 's/^.*designated => //p'; }
PREVIOUS="$TARGET"
for old in "${OLD_NAMES[@]}"; do
  [ -d "$PREVIOUS" ] || PREVIOUS="/Applications/$old.app"
done
if [ ! -d "$PREVIOUS" ] || [ "$(requirement "$PREVIOUS")" != "$(requirement "$BUILT")" ]; then
  for service in ScreenCapture AudioCapture Microphone; do
    tccutil reset "$service" local.my-tools >/dev/null || true
  done
  echo "Chữ ký app đã đổi: lần ghi đầu tiên hãy cho phép lại quyền micro và âm thanh hệ thống."
fi

rm -rf "$TARGET"
for old in "${OLD_NAMES[@]}"; do rm -rf "/Applications/$old.app"; done
# Chuyển hẳn đi để máy chỉ có một bản, tránh macOS lẫn quyền giữa hai bản.
mv "$BUILT" "$TARGET"
open "$TARGET"
echo "Đã cài: $TARGET"
