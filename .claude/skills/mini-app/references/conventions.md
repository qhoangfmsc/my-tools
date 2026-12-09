# Quy ước viết code

Dự án đã lớn, nên mọi thứ dưới đây được `tests/conventions.test.ts` kiểm tự động (chạy trong `npm test`).
Test đỏ thì sửa code cho đúng quy ước, đừng sửa test cho qua.

## 1. Ngôn ngữ: code tiếng Anh, chỉ chữ hiển thị cho người dùng là tiếng Việt
| Thứ | Ngôn ngữ | Ví dụ |
|---|---|---|
| Chữ người dùng nhìn thấy: nhãn giao diện, thông báo lỗi hiện cho người dùng (`new Error('…')` được toast), nội dung bài học/danh mục, tên hiển thị | Tiếng Việt | `name: 'Phòng chat'` |
| Chú thích code (`//`, `/** */`, `/* */`, `#` trong shell, CSS, Prisma, Swift), tên test (`it('…')`), log (`console.*`), thông báo của script | Tiếng Anh | `// Drop focus so Enter moves on.` |
| Prompt gửi AI (câu lệnh hệ thống, mẫu JSON) | Tiếng Anh, kèm dòng bắt AI viết phần người dùng đọc bằng tiếng Việt | `"summary": "2-4 sentences in Vietnamese"` |
| Mã mini app, tên thư mục, tên file | Tiếng Anh | `chat-room/`, `RoomPane.tsx` |
| Biến, hàm, kiểu, hằng, khoá object, tên cột/bảng Prisma, khoá lưu, tên sự kiện IPC | Tiếng Anh | `useChatRoom`, `ChatMessage` |
| Giá trị chuỗi lưu lại hay trao đổi (enum, `kind`, khoá JSON, tên lớp CSS, id) | Tiếng Anh | `'garden'`, `'lunar-new-year'`, `'tiptoe'` |

- **Mã mini app đặt theo chức năng, bằng tiếng Anh**, không phiên âm tên tiếng Việt: Phòng chat là `chat-room`
  (không phải `ket-noi`), Máy tính là `system-monitor` (không phải `may-tinh`). Tên hiển thị tiếng Việt nằm ở `info.name`.
- Không viết tiếng Việt, có dấu hay không dấu, vào code ngoài chữ hiển thị (`tenGiacMo`, `phanThu`, `'nhay-mua'`). Cần nói về thứ chỉ có ở Việt Nam
  (Tết, Trung thu) thì dịch nghĩa: `lunar-new-year`, `mid-autumn`.
- Test bắt: mã mini app, tên file/thư mục, mọi tên trong mã (đọc bằng TypeScript, nên chữ trên giao diện không bị bắt nhầm),
  chú thích (mọi loại file), tên test và log. Prompt và giá trị lưu thì do người viết giữ (review).
- **Ngoại lệ**: `src/tools/dream/shared/upgrade.ts` giữ các tên cũ không dấu (`'dung'`, `'nhay-mua'`…) vì nó chuyển dữ liệu đã lưu
  sang tên tiếng Anh (khai ở `LEGACY_VIETNAMESE` trong test). Vài file quote tiếng Việt có chủ đích trong chú thích (vần, từ điển,
  câu ví dụ của Soạn nhạc) được liệt kê ở `QUOTES_VIETNAMESE`. Migration Prisma đã áp dụng thì không sửa.
- Đổi tên một giá trị đã lưu: viết bước nâng cấp chạy lúc nạp dữ liệu (như `dream/shared/upgrade.ts`, `garden/main/upgrade.ts`), cho nó
  chạy lại nhiều lần vẫn đúng, kèm test (xem mục 4).

## 2. Tên theo mã mini app
Với mã `chat-room` (camelCase `chatRoom`, PascalCase `ChatRoom`):
| Thứ | Tên |
|---|---|
| Thư mục | `src/tools/chat-room/` |
| `info.ts` | `export const chatRoom: ToolInfo = { id: 'chat-room', … }` (test đòi `id` khớp tên thư mục) |
| Phần chạy nền / giao diện / cầu IPC | `chatRoomMain`, `chatRoomRenderer`, `chatRoomBridge` |
| Kiểu API | `ChatRoomApi` (ở `shared/api.ts`) |
| Gắn vào `window` | `window.chatRoom` (khoá trong `src/tools/preload.ts`; `renderer/api.ts` đọc đúng tên đó) |
| Store zustand | `useChatRoom` |
| Khoá `SettingsStore`, file, thư mục dữ liệu | `chat-room`, `chat-room-…` |
| Prisma | `prisma/schema/chat-room.prisma`, bảng mở đầu `Chat…` (từ đầu của mã, viết hoa chữ đầu) |
| Test | `tests/chat-room.test.ts` |
Ngoại lệ cũ: `voice-assistant` gắn vào `window.voice`. App mới theo bảng trên.

## 3. Tầng và hướng import
```
shared/   luật thuần, kiểu: KHÔNG import electron, react, node:*, main, renderer, web
main/     chạy nền (Electron, Node): không import renderer, web
renderer/ web/   giao diện: không import main, electron
core/     không biết mini app nào, chỉ import danh sách đăng ký src/tools/{main,preload,renderer,web}.ts
tools/<a> không import tools/<b> (cần dùng chung thì chuyển vào core/ và ghi vào skill)
```
Cần chia sẻ chữ/giá trị giữa main và giao diện thì đặt ở `shared/` (ví dụ `core/shared/share-cards.ts`).

## 4. Dữ liệu đã lưu và đổi tên
- Khoá `SettingsStore`, tên bảng, tên file bắt đầu bằng mã mini app để được tính dung lượng (`structure.md`, mục "Đặt tên để được tính dung lượng").
- **Đổi mã mini app, tên bảng, khoá cài đặt hay giá trị đã lưu thì phải kèm migration giữ dữ liệu cũ**: thêm
  `prisma/schema/migrations/<giờ>_<tên>/migration.sql` (đổi tên bảng/index, `UPDATE "AppSetting"` đổi khoá và mã nằm trong
  JSON, ví dụ `20261209100000_english_ids`). Thử trên bản sao DB thật trước khi báo xong:
  `DATABASE_URL="file:<bản sao>" npx prisma migrate deploy`, rồi
  `npx prisma migrate diff --from-url "file:<bản sao>" --to-schema-datamodel prisma/schema --exit-code` phải báo không lệch.
- Thêm trường mới thì có giá trị mặc định (dữ liệu cũ không khớp schema bị coi như chưa có gì).

## 5. Quy mô
- File mã không quá **800 dòng** (trừ `shared/content/` là dữ liệu bài học). Dài hơn thì tách theo việc: mỗi màn một file,
  luật thuần ra `shared/`, hình vẽ ra `art/`.
- Một file một việc, tên file nói việc đó. Component React là PascalCase `.tsx`, còn lại camelCase hoặc kebab-case `.ts`.
- Hàm thuần nhận `now`/`random` từ ngoài vào, test không phụ thuộc giờ máy hay may rủi.

## 6. Cổng kiểm tra: lỗi là dừng, không build hay cài được
`npm run check` chạy bốn việc liên tiếp, **mọi lần `npm run build`, `package`, `app`, `install-app` đều chạy nó trước** (qua `prebuild`),
nên mã còn lỗi thì không ra được bản app. Git hook `pre-commit` (`.githooks/`, tự bật khi `npm install`) chạy `check:fast`.
| Lệnh | Bắt gì |
|---|---|
| `npm run typecheck` | Lỗi kiểu, **import/biến/tham số thừa** (`noUnusedLocals`, `noUnusedParameters`), nhánh không trả về, `switch` rơi xuống, `import` thiếu `type` (`verbatimModuleSyntax`) |
| `npm run lint` (ESLint, `eslint.config.mjs`) | `any`, Promise bỏ lửng (`no-floating-promises`: cố ý thì viết `void …`), `console.log`, `==`, `let` không đổi, `throw` mất nguyên nhân (thêm `{ cause: error }`), quy tắc hooks của React, import kiểu |
| `npm run knip` (`knip.json`) | **File, export, kiểu, thư viện không ai dùng**; export trùng. Chỉ dùng trong chính file thì bỏ chữ `export` |
| `npm test` | Test logic và `tests/conventions.test.ts` |
- Sửa tự động: `npm run lint:fix`, `npx knip --fix --fix-type exports,types`.
- Bị lint chặn thì sửa mã, không tắt rule. Thật sự cần ngoại lệ thì viết `// eslint-disable-next-line <rule>` kèm **lý do** ngay trên đó
  (ví dụ cầu IPC `call` trả `any` vì kiểu do `shared/api.ts` quyết định).
- **Nợ đã biết**: `react-hooks/exhaustive-deps` đang tắt vì khoảng 60 effect cố ý chỉ chạy lúc mở màn hay khi đổi mã; viết effect mới vẫn nên khai đủ deps.
  `no-unbound-method` và `require-await` cũng tắt có chủ ý (xem ghi chú trong `eslint.config.mjs`).
- Dữ liệu từ ngoài (JSON của CLI, HTTP, file) khai kiểu lỏng với trường tùy chọn (xem `CliEvent` ở `core/main/ai/claude.ts`) hoặc kiểm bằng zod, không `as any`.
  Dòng đọc từ Prisma dùng kiểu sinh sẵn (`import type { ComposeSong } from '@prisma/client'`), không `r: any`.
- Cần dùng lại hàm giữa vài mini app thì đưa vào `core/`; trùng lặp trong cùng một app thì gom vào `shared/`.

## 7. Làm mini app mới: quy trình
1. `npm run new-tool -- <mã-tiếng-Anh> "<Tên tiếng Việt>" "<Mô tả>"` (script từ chối mã lẫn tiếng Việt).
2. Nhìn bảng ở `SKILL.md` xem cái cần đã có chưa; có thì dùng.
3. Có chia sẻ vào Phòng chat thì làm thêm mục "Thiệp chia sẻ" ở `lan.md`: dòng ở `core/shared/share-cards.ts`, ảnh `og-<kind>.jpg`, tên app đứng đầu lời nhắn.
4. Dữ liệu nhiều dòng: `prisma/schema/<mã>.prisma` + migration.
5. Viết test cho luật thuần ở `shared/` (`tests/<mã>.test.ts`).
6. `npm run check && npm run build` (build tự chạy `check`). Đổi giao diện thì mở app cho người dùng xem.

## 8. Trước khi báo xong (soát nhanh)
- [ ] Tên, chú thích, tên test, log, prompt đều tiếng Anh; chỉ chữ hiển thị cho người dùng là tiếng Việt.
- [ ] Không import ngược tầng, không import chéo mini app.
- [ ] Đồ dùng chung mới đã ghi vào skill; không viết bản riêng của thứ đã có.
- [ ] Dữ liệu cũ vẫn đọc được (migration nếu đổi tên/hình dạng).
- [ ] `npm run check` xanh (kiểu, lint, đồ thừa, test) và `npm run build` ra bản app.
