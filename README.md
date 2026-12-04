# Clove Help

App máy tính chứa nhiều tool cá nhân. Mở app là tới màn chào để chọn tool; mọi tool dùng chung cửa sổ, chế độ overlay, menu bar, phím tắt và tự cập nhật.

| Tool | Mô tả |
|---|---|
| Dịch giọng nói | Nghe → chép lời bằng Whisper trên máy → phụ đề tiếng Việt và gợi ý câu đáp bằng Claude Code CLI |
| Phỏng vấn | Phân tích CV theo JD, kho câu hỏi kèm đáp án theo chủ đề và level, ghi chép kinh nghiệm |
| Nhân vật | Clove 2D chớp mắt, nói theo giọng bạn, vài biểu cảm; dùng thay webcam qua OBS Virtual Camera |

## Cài đặt (macOS 14.2+)

Cần: Node 22+, Homebrew, Claude Code CLI đã đăng nhập (`claude auth login`). Không cần Docker; dữ liệu nằm trong SQLite.

```bash
npm run setup        # whisper.cpp, ffmpeg, model (~1 GB), thư viện, cơ sở dữ liệu
npm run install-app  # đóng gói, cài vào /Applications và mở
```

Sau lần đầu có thể bấm đúp `Cài và mở app.command`, hoặc mở **Clove Help** như mọi app khác. Khi mã nguồn trong thư mục này thay đổi, app hiện **"Có bản cập nhật mới"**.

`npm run dev` dùng khi phát triển. Âm thanh hệ thống thường không ghi được ở chế độ này vì macOS gắn quyền cho Terminal/IDE.

## Cách dùng

- **Cửa sổ thường** (mặc định): như mọi app.
- **Overlay** (bật bằng nút ở góc phải trên): khung nhỏ luôn nổi; ẩn đi thì thành tab ở mép màn hình (rê chuột để nhô ra, bấm để mở, kéo để dời). App nhớ chế độ đã chọn.
- Nút logo ở góc trái trên ("Chào Sếp") đưa về màn chọn tool, tách riêng khỏi menu của từng tool ở giữa. Về đó thì việc đang chạy (ví dụ ghi âm) vẫn tiếp tục.
- **Cài đặt chung** (từ màn chào): đánh sao tool quan trọng để nó đứng đầu, và kéo thả để đổi thứ tự.
- **Khoá tool** (ổ khoá trong Cài đặt chung): một mật khẩu chung (từ 6 ký tự), tắt app là khoá lại; mỗi tool chọn thời gian phiên (mỗi lần mở, 5 phút, 1 giờ, 24 giờ, đến khi tắt app), tính từ lúc ngừng dùng. Phiên từ 5 phút trở xuống bị khoá khi máy ngủ hoặc khoá màn hình. Quên mật khẩu thì đặt lại sau khi macOS xác minh chủ máy. Đây là khoá cửa vào: dữ liệu trên đĩa không được mã hoá.
- Tool chỉ khởi động khi được mở lần đầu; phím tắt của tool có hiệu lực từ lúc đó.

| Phím | Tác dụng |
|---|---|
| Ctrl+Shift+T | Hiện / ẩn app |
| Esc | Quay lại / ẩn overlay |
| Ctrl+Shift+Space | Dịch giọng nói: bắt đầu / dừng ghi |
| Ctrl+Shift+Return | Dịch giọng nói: gửi ngay phần đã nghe |

### Dịch giọng nói

- Nội dung nghe được (micro, âm thanh máy, file) hiện bên trái kèm tiếng Việt; gợi ý trả lời ở bên phải.
- Lần đầu ghi, cấp quyền **Microphone** và **Screen & System Audio Recording**, rồi mở lại app.
- Nút Tự động: đang ghi mà ngừng nói đủ số giây đã chọn thì gợi ý luôn.
- Bôi đen chữ trong tin nhắn để giải nghĩa bằng Claude hoặc tra Từ điển macOS.

### Phỏng vấn

- **Phân tích**: upload nhiều CV (PDF, DOCX, MD, TXT; không đọc được file scan), tick chọn CV cần so, bấm con mắt để xem bằng Quick Look. Dán nội dung JD hoặc link tin tuyển dụng (trang đòi đăng nhập thì phải dán chữ). Kết quả: điều cần lưu ý và trọng tâm, đánh giá kiểu HR khó tính, so sánh CV, từng yêu cầu JD, cách nói khéo, chủ đề cần ôn.
- **Ôn tập**: mở hoặc tạo một chủ đề là soạn luôn câu hỏi Junior, Middle, Senior, kèm đáp án và cách nói. Xóa, star, tự thêm câu (bỏ trống đáp án thì AI viết).
- **Ghi chép**: feedback sau phỏng vấn; được tính đến khi phân tích và soạn câu hỏi.

### Nhân vật

- **Thả Clove ra màn hình** mở một cửa sổ 16:9 không viền. Trong OBS: thêm "macOS Screen Capture" → Window Capture → cửa sổ "Clove Avatar" → Fit to screen → **Start Virtual Camera**; app gọi video chọn "OBS Virtual Camera" (hướng dẫn đầy đủ ngay trong tool).
- 8 biểu cảm. Chọn tay (⌃⌥1…8) hoặc **tự đổi theo ngưỡng**: tối đa 6 mốc âm lượng, mỗi mốc chọn biểu cảm và chuyển động; chỉnh thời gian giữ mặt và trạng thái khi im lặng lâu. ⌃⌥0 bật tắt tự đổi.
- Nền: trong suốt (chỉ còn Clove trên màn hình) hoặc các màu; mỗi mục cài đặt thu gọn được.
- **Xem thử** diễn lần lượt theo đúng các mốc đang cài, có giọng đọc của macOS.
- Phím tắt chỉ có hiệu lực khi cửa sổ nhân vật đang mở. Micro chỉ dùng để đo độ to, không ghi lại.
- Đổi ảnh gốc `resources/icons/source.png` thì chạy `npm run avatar` để tách lại lớp (toạ độ khuôn mặt nằm trong `scripts/make-avatar.swift`).

## Cấu trúc

```
src/
  core/                 khung app, không biết gì về tool cụ thể
    main/               cửa sổ, tab mép, phím tắt, cập nhật, SQLite, Claude CLI, nạp tool
    preload/  shared/
    renderer/           Dashboard, cài đặt chung, header, component dùng chung
  tools/
    main.ts  preload.ts  renderer.ts     danh sách đăng ký tool
    voice-assistant/
      info.ts           mã, tên, mô tả
      main/             phần chạy nền
      preload.ts        cầu IPC
      shared/           kiểu dữ liệu dùng chung
      renderer/         giao diện
prisma/schema/          base.prisma + mỗi tool một file
```

## Thêm tool mới

1. Tạo `src/tools/<ma-tool>/info.ts` xuất một `ToolInfo` (mã chỉ gồm chữ thường và gạch nối).
2. Phần nền `main/index.ts`: xuất `MainTool` có `activate(context)`, trả về `{ dispose() }`. `context` cho sẵn IPC, gửi sự kiện, báo trạng thái bận và phím tắt. Thêm vào `src/tools/main.ts`.
3. Nếu giao diện cần gọi phần nền: viết `preload.ts` (xem tool giọng nói), thêm vào `src/tools/preload.ts`.
4. Giao diện `renderer/index.ts`: xuất `RendererTool`; module của nó có `Screen` (đặt `<AppHeader>` trên cùng) và `start()`. Thêm vào `src/tools/renderer.ts`, tool sẽ tự hiện ở Dashboard.
5. Nếu cần lưu dữ liệu: tạo `prisma/schema/<ma-tool>.prisma` (tên model có tiền tố của tool) rồi chạy
   `DATABASE_URL="file:$PWD/out/dev.db" npx prisma migrate dev --name <ten>`.
   Cài đặt đơn giản thì dùng `SettingsStore`, không cần bảng mới.

CSS riêng của tool: thêm một dòng `@import` trong `src/core/renderer/styles/index.css`.

## Dữ liệu và riêng tư

Mọi thứ nằm ở `~/Library/Application Support/my-tools/` (`my-tools.db`, model). Audio được xử lý trên máy và không lưu lại. Văn bản gửi cho Claude (gồm cả CV, JD, ghi chép) đi qua dịch vụ Anthropic; Claude CLI chạy không có tool, MCP, plugin hay hook. Hãy báo cho người đối thoại khi bạn ghi âm họ, theo quy định nơi bạn ở.

## Icon

Icon app sinh từ `resources/icons/source.png` (PNG nền trong suốt, nên từ 1024×1024; icon app được lót khối trắng): `npm run icons`.

## Kiểm thử

```bash
npm run typecheck
npm test
RUN_INTEGRATION=1 npm test   # chạy thật Whisper, VAD, ffmpeg, Claude (macOS)
```
