---
name: mini-app
description: Cách tạo và sửa mini app trong Our World cho đồng bộ cả dự án. Dùng khi thêm app mới, thêm màn hình, danh sách, popup, nút, cài đặt, thông báo/nhắc giờ, dùng micro hoặc chép lời, gọi AI, lưu dữ liệu, thêm hiệu ứng hay chuyển cảnh, chia sẻ vào Phòng chat, đặt tên file/biến/bảng/mã app, đổi tên dữ liệu đã lưu trong src/tools/ hoặc src/core/.
---

# Làm mini app trong Our World

## Nguyên tắc
1. **Dùng lại trước, viết mới sau.** Tra bảng dưới; có rồi thì dùng, thiếu chút thì thêm tuỳ chọn vào bản chung.
2. Mini app chỉ nói chuyện với khung qua `ToolContext`, `BackgroundContext` và `core.*`. Không import mini app khác.
3. Hai mini app cần cùng một thứ thì chuyển nó vào `src/core/`, rồi ghi vào bảng này.
4. **Lỗi phải tự sửa**: tự làm lại trước, rồi nút làm đúng việc, rồi câu có bước tiếp theo (`references/errors.md`).
5. **Code luôn tiếng Anh** (chú thích, tên test, log, prompt gửi AI, mọi tên và giá trị lưu); **tiếng Việt chỉ là chữ hiển thị cho người dùng**. Quy ước đầy đủ: `references/conventions.md`.

## Tạo app mới
```bash
npm run new-tool -- notebook "Sổ tay" "Ghi chép nhanh"
```
Có ngay đủ khung (info, main, preload, store, màn hình, icon tạm) và đã đăng ký. Chi tiết: `references/structure.md`.

## Cần gì thì mở tài liệu nào
| Cần | Dùng | Cách dùng |
|---|---|---|
| Khung app, cấu trúc thư mục, IPC, lưu dữ liệu, AI, phím tắt | `ToolContext`, `SettingsStore`, `ClaudeProvider` | `references/structure.md` |
| Thông báo, nhắc giờ | `core/main/reminder.ts` | `references/reminders.md` |
| Thẻ thông báo trượt từ trên xuống (app và web), tiếng chuông, gộp "n tin nhắn mới" | `core/renderer/notice/`, `notify(…, { chime, tag, detail })` | `references/reminders.md`, mục "Thẻ thông báo trong app" |
| Mini app cho người dùng nhập nhạc (hiện trong Nghe nhạc) | `main/sounds.ts` + `MainTool.sounds` | `references/structure.md` |
| Có cái mới mỗi ngày muốn hiện ở "Thông báo hôm nay" | `main/brief.ts` + `MainTool.brief` | `references/structure.md` |
| Hiện gì đó ngay khi vào app (sau khi mở khoá) | `ToolInfo.startup` + `ToolModule.Startup` (`core/renderer/components/Startup.tsx`) | `references/structure.md` |
| Micro, ghi âm, chép lời, file WAV | `core/renderer/audio/`, `core/main/speech/` | `references/audio.md` |
| Header, danh sách, nút xoá, popup, tooltip, nút chờ, cài đặt, báo lỗi, lớp CSS | `core/renderer/components/` | `references/ui.md` |
| Chuyển cảnh, hiệu ứng | `Flight` | `references/effects.md` |
| App nặng, chậm, tốn CPU/GPU/RAM, cần tối ưu hoặc đo | skill `performance` (đo bên ngoài app, không đưa số liệu lên giao diện) | `.claude/skills/performance/SKILL.md` |
| Lỗi: CLI Claude biến mất, hết đăng nhập, `/usage` hỏng; viết thông báo lỗi mới | `core/main/ai/recovery.ts`, `locate.ts`, `claude-setup.ts`, `ClaudeHelp.tsx` | `references/errors.md` |
| Chat, chia sẻ cho điện thoại/iPad/máy khác trong cùng mạng | `ToolContext.lan` (`core/main/lan/`) | `references/lan.md` |
| Nhận file từ ngoài, mở server, đọc web hay email, bản đóng gói | `core/main/security/` | `references/security.md` |
| Thiệp chia sẻ (ảnh xem trước, lời nhắn "Tên app: …") | `core/shared/share-cards.ts` | `references/lan.md`, mục "Thiệp chia sẻ" |
| Thêm hay sửa nhân vật, dáng, vẻ mặt, hình động trong Nhật ký giấc mơ (giữ nhẹ CPU/GPU/RAM) | `dream/renderer/Character.tsx`, `Poses.tsx`, `dream.css` | `references/character.md` |
| Đặt tên, tầng import, cỡ file, đổi tên dữ liệu đã lưu, quy trình làm app mới | `tests/conventions.test.ts` | `references/conventions.md` |

## Trước khi báo xong
```bash
npm run check && npm run build
```
`check` = typecheck + ESLint + knip (file/export/thư viện thừa) + test; `build`, `package`, `install-app` tự chạy nó trước nên lỗi là không ra được app. Chi tiết: `references/conventions.md`, mục 6.
`tests/conventions.test.ts` bắt các lỗi lệch quy ước (tiếng Việt lọt vào code, cổng kiểm tra bị gỡ, import ngược tầng hoặc chéo app, file quá dài,
bảng Prisma sai tên, thiếu thiệp chia sẻ, tự gọi getUserMedia/Notification, quên đăng ký, thêm đồ dùng chung mà chưa ghi vào skill). Đổi giao diện thì mở app cho người dùng xem
(`references/structure.md`, mục chạy thử).
