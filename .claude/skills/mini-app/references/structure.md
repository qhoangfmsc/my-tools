# Cấu trúc một mini app

```
src/tools/<mã>/
  info.ts          ToolInfo: id, name, description, windowSize? (cửa sổ tự nới khi vào app), notices? (app có thông báo: mở app mà chưa bật thông báo trên máy thì hiện popup mời bật),
                   panel? (khung bên phải dùng ở mọi màn hình, xem ui.md mục "Khung bên hông"), dropdown? (thẻ nhỏ xổ từ thanh trên)
  main/index.ts    MainTool { info, activate(tool), background?(context) }
  preload.ts       <tên>Bridge: cầu IPC, thành window.<tên>
  shared/          kiểu dữ liệu, luật thuần (không đụng Electron/DOM) để test được
  renderer/        index.ts (RendererTool), module.tsx (ToolModule), Screen.tsx, store.ts (zustand), api.ts
```
Đăng ký ở `src/tools/{main,preload,renderer}.ts` (script `new-tool` làm sẵn). Cách đặt tên và quy ước tầng: `conventions.md`. CSS riêng: thêm một dòng
`@import` trong `src/core/renderer/styles/index.css`.

## ToolModule (giao diện)
- `Screen`: cả màn hình, tự đặt `<AppHeader>` trên cùng.
- `start()`: chạy một lần khi mở app lần đầu.
- `escape()`: trả `true` nếu đã tự xử lý Esc (đóng popup, quay lại màn trước).
- `Panel`: giao diện khung bên hông, chỉ khi `info.panel` có khai (ui.md, mục "Khung bên hông").

## ToolContext (phần chạy nền, chỉ khởi động khi người dùng mở app)
- `ipc.handle('ten:viec', [zodSchema, …], fn)`: mọi tham số đều phải qua schema.
- `emit(event)`: đẩy sự kiện lên giao diện (preload dùng `subscribe`).
- `setActivity('recording' | 'processing' | 'idle')`: đang bận thì Home hiện nhãn và app không tự cập nhật.
- `setShortcuts([{ action, accelerator, run }])`, `window()`, `assertNotUpdating()`.
- `notify(message, options)`: như `BackgroundContext.notify` (reminders.md, mục "Thẻ thông báo trong app"), dùng khi app đang chạy, ví dụ báo việc chạy lâu đã xong.
- Trả về `{ dispose() }`: tắt hết timer, tiến trình con.

## Widget macOS (WidgetKit)
Mẫu: `tools/garden/widget-mac/` (Swift, chỉ hiển thị), `shared/widget.ts` (tính sẵn 24 giờ), `main/widget-mac.ts`
(thư mục dùng chung và lệnh từ nút), `scripts/widget-mac.sh` (build, ký, gắn vào app; cần Xcode và Apple Development).
Đổi tên hình hay trường dữ liệu thì sửa cả `art.tsx`, `shared/widget.ts` và `GardenWidget.swift`.

## Lưu dữ liệu
Dữ liệu gọn (cài đặt, tiến độ, game): `SettingsStore`, không cần bảng mới.
```ts
const store = new SettingsStore<State>(info.id, zodObject, EMPTY)
await store.load()                 // thiếu trường thì lấy mặc định
await store.update({ count: 1 })   // chỉ nhận trường có trong schema
```
Chú ý: dữ liệu cũ **không khớp schema bị coi như chưa có gì**. Đổi hình dạng dữ liệu thì thêm trường mới
(có mặc định) hoặc đổi dữ liệu cũ trước `load()` (xem `tools/garden/main/index.ts`, `upgradeSaved`).

Dữ liệu nhiều dòng (bài hát, tin nhắn): thêm `prisma/schema/<mã>.prisma` (tên model có tiền tố của app, ví dụ `chat-room` → `ChatMessage`) rồi
`DATABASE_URL="file:$PWD/out/dev.db" npx prisma migrate dev --name <ten>`.

### Đặt tên để được tính dung lượng
Tab "Dung lượng mini app" (`core.storage.tools()`, luật ở `core/shared/storage.ts`) nhận ra dữ liệu của app theo tên:
khoá `SettingsStore` là `<mã>` hoặc `<mã>-…`; thư mục/file trong thư mục dữ liệu là `<mã>-…` (ví dụ `dream-images`);
tên bảng Prisma bắt đầu bằng từ đầu của mã viết hoa chữ đầu (`voice-assistant` → `VoiceSession`). Đặt khác thì
dữ liệu bị tính vào phần "dùng chung".
Hiện dung lượng cho người dùng: `readableSize` (`core/shared/storage.ts`), cùng kiểu Finder như ở Cài đặt.

## Nhạc người dùng nhập (hiện trong Nghe nhạc)
Mini app nào cho người dùng nhập nhạc (file, link, beat) thì khai đúng một chỗ: `main/sounds.ts`, export `<tên>Sounds: SoundProvider`
(`list`, `read`), rồi thêm `sounds: <tên>Sounds` vào `MainTool`. Nghe nhạc đọc thẳng file gốc, không chép.
- Chỉ nhạc người dùng nhập. Không đưa tiếng động, âm nền tổng hợp, nhạc đóng gói sẵn trong app, bản thu giọng.
- Một danh sách chứa cả nhạc lẫn hiệu ứng thì ghi loại lúc nhập (mẫu: `SoundFile.kind` của `dream`).
- Gỡ lỗi: bài trong kho có khoá `<mã app>/<id>` (cột `MusicTrack.sharedKey`); app không đọc được thì có dòng
  `Could not list the sounds of <mã>` trong log. `tests/conventions.test.ts` nhắc khi app nhập âm thanh mà chưa khai.

## Thông báo hôm nay (mini app `today`)
- Mini app có cái mới mỗi ngày thì khai `main/brief.ts`, export `<tên>Brief: BriefProvider` (`today(now)` trả `title`, `items`, `note`), thêm
  `brief: <tên>Brief` vào `MainTool`. Popup tự thêm một tab; app đang khoá thì chỉ hiện nút mở khoá. Mẫu: `tools/job-search/main/brief.ts`.
- Lỗi của một app không làm hỏng popup: log `Could not list the news of today of <mã>`, tab đó báo thử lại.
- `ToolInfo.startup` + `ToolModule.Startup`: app được nạp lúc mở (chỉ sau khi Our World đã mở khoá) và tự quyết có hiện gì không.

## Luật chơi, tính toán
Viết thành hàm thuần trong `shared/` nhận `now`, `random` từ ngoài vào (xem `tools/garden/shared/game.ts`)
để test không phụ thuộc giờ máy hay may rủi. Ngày giờ: `core/shared/date.ts` (`dateKey`, `daysBetween`,
`within`). Tìm không dấu: `fold`; ngày giờ đầy đủ: `formatStamp` (`core/shared/text.ts`).

## Gọi AI
```ts
const ai = new ClaudeProvider(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), model, systemPrompt, persist: false, timeoutMs }))
const { text } = await ai.send({ appSessionId: randomUUID(), claudeSessionId: null, prompt, onDelta: () => {} })
ai.dispose()
```
Gửi kèm ảnh: `images: [{ mediaType, data }]` (base64). Số token của lượt: `usage` trong kết quả.
Mức đã dùng của gói: `claudeUsage()` (`core/main/ai/claude-usage.ts`).
Claude có công cụ (tìm web, đọc/sửa file, MCP, hỏi quyền người dùng qua stdio) và chế độ sửa chính mã nguồn Our World: xem `tools/assistant/main/agent.ts`.
Mở Claude Desktop (chỉ mở app, không chuyển cuộc chat), Remote Control (`claude --bg --remote-control --resume`): `tools/assistant/main/desktop.ts`. Tin cậy thư mục cho Claude Code (`~/.claude.json`): `tools/assistant/main/trust.ts`.
Thư mục mã nguồn của app (bản cài nhớ nơi nó được build): `projectDir()` ở `core/main/env.ts`.

## Chế độ Dev / User
Nút cạnh nút Claude trên thanh trên (`core/renderer/components/ModeSwitch.tsx`, logic ở `core/main/update/mode.ts`, script `scripts/switch-mode.sh`).
User = bản đã cài; Dev = `electron-vite dev` chạy thẳng từ mã nguồn, sửa file là giao diện tự tải lại, không đóng gói. Hai bản dùng chung thư mục dữ liệu
và khoá một-cửa-sổ, nên chuyển chế độ là đóng bản này rồi mở bản kia. Khi người dùng đang ở Dev, chạy thử ngay trên chính bản Dev đó.

## Chạy thử cho người dùng xem
Mở cửa sổ thật (không chạy ẩn), dùng dữ liệu giả ở thư mục riêng, báo trước khi mở hoặc cho script bấm:
```bash
npm run build
APP_USER_DATA=<thư mục tạm> bash scripts/migrate.sh
APP_USER_DATA=<thư mục tạm> npx electron .
```
Không cài đè bản đang dùng, không tắt app thật khi chưa được yêu cầu.
