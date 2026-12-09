---
name: mini-app
description: Cách tạo và sửa mini app trong Our Globe cho đồng bộ cả dự án. Dùng khi thêm app mới, thêm màn hình, danh sách, popup, nút, cài đặt, thông báo/nhắc giờ, dùng micro hoặc chép lời, gọi AI, lưu dữ liệu, thêm hiệu ứng hay chuyển cảnh trong src/tools/ hoặc src/core/.
---

# Làm mini app trong Our Globe

## Nguyên tắc
1. **Dùng lại trước, viết mới sau.** Tra bảng dưới; có rồi thì dùng, thiếu chút thì thêm tuỳ chọn vào bản chung.
2. Mini app chỉ nói chuyện với khung qua `ToolContext`, `BackgroundContext` và `core.*`. Không import mini app khác.
3. Hai mini app cần cùng một thứ thì chuyển nó vào `src/core/`, rồi ghi vào bảng này.
4. Chữ trên giao diện và chú thích viết tiếng Việt.

## Tạo app mới
```bash
npm run new-tool -- so-tay "Sổ tay" "Ghi chép nhanh"
```
Có ngay đủ khung (info, main, preload, store, màn hình, icon tạm) và đã đăng ký. Chi tiết: `references/structure.md`.

## Cần gì thì mở tài liệu nào
| Cần | Dùng | Cách dùng |
|---|---|---|
| Khung app, cấu trúc thư mục, IPC, lưu dữ liệu, AI, phím tắt | `ToolContext`, `SettingsStore`, `ClaudeProvider` | `references/structure.md` |
| Thông báo, nhắc giờ | `core/main/reminder.ts` | `references/reminders.md` |
| Micro, ghi âm, chép lời, file WAV | `core/renderer/audio/`, `core/main/speech/` | `references/audio.md` |
| Header, danh sách, nút xoá, popup, tooltip, nút chờ, cài đặt, báo lỗi, lớp CSS | `core/renderer/components/` | `references/ui.md` |
| Chuyển cảnh, hiệu ứng, đo CPU/RAM | `Flight`, `UsagePanel` | `references/effects.md` |
| Chat, chia sẻ cho điện thoại/iPad/máy khác trong cùng mạng | `ToolContext.lan` (`core/main/lan/`) | `references/lan.md` |

## Trước khi báo xong
```bash
npm run typecheck && npm test && npm run build
```
`tests/conventions.test.ts` bắt các lỗi lệch quy ước (tự gọi getUserMedia/Notification, import chéo app,
quên đăng ký, thêm đồ dùng chung mà chưa ghi vào skill). Đổi giao diện thì mở app cho người dùng xem
(`references/structure.md`, mục chạy thử).
