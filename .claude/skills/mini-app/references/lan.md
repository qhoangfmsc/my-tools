# Mạng nội bộ: phòng chat và chia sẻ cho thiết bị khác

Máy chủ nằm ở khung app (`src/core/main/lan/`), không thuộc mini app nào, để mini app nào cũng chia sẻ được.
Mini app **Phòng chat** (mã `chat-room`) (`tools/chat-room/`) chỉ là giao diện quản lý của host. Thiết bị khác (iPhone, iPad, máy khác) vào
bằng trình duyệt qua trang web `src/core/renderer/web.html`, không cài gì.

## Ý tưởng
- **Mỗi mạng (router) là một phòng.** Mã phòng = địa chỉ MAC router (`r-…`), không đọc được thì theo dải mạng (`s-…`).
  Máy đổi Wi‑Fi thì sang phòng khác; về lại mạng cũ thì phòng cũ (kèm lịch sử chat) hiện lại. Tên phòng host đổi được.
- Ai quét QR / mở địa chỉ là vào, **không cần duyệt**. Host có thể mời ra (vào lại được) hoặc chặn hẳn thiết bị.
- **Máy nào chạy Our World cũng mở phòng và làm host được** (MacBook, Mac mini, máy Windows…). Mỗi máy host có phòng,
  cổng và lịch sử chat riêng; phòng của hai máy host trong cùng một mạng **chưa** gộp với nhau.
- Host dùng ngay trong app Our World (mini app Phòng chat), không cần mở trang web.
- Chia sẻ: link `http://<ip-máy-host>:<cổng>/` (hoặc mã QR) kèm lời nhắn mặc định (`defaultInvite`: "Phòng chat: …"). Dán link vào ứng dụng
  nhắn tin sẽ hiện **thiệp mời** (xem "Thiệp chia sẻ" bên dưới): máy chủ điền các `__OG_…__` trong
  `web.html` theo phòng hoặc theo mục chia sẻ. Link chỉ mở được khi cùng mạng; ứng dụng nhắn tin lấy ảnh xem trước từ máy chủ của chính nó
  (Zalo, Messenger, WhatsApp) sẽ không thấy được vì không vào được mạng nhà, còn iMessage lấy ngay trên máy gửi thì thấy.
- Máy host ngủ hoặc tắt app thì mất host: trang web báo "Chưa có ai host" và tự nối lại khi host mở lại.

## Dùng từ mini app
`ToolContext.lan` (`core/main/lan/index.ts`, kiểu `Lan`): `status()`, `start()/stop()`, `say(roomId, text)`, `history`,
`renameRoom`, `kick/block/unblock`, `onlineRooms()` (phòng đang vào được), `subscribe(listener)`. Mini app không tự mở
cổng, không import `core/main/lan/hub`.

## Giao thức (cho trang web)
Không thư viện: SSE cho chiều xuống, `POST` JSON cho chiều lên. Máy chủ biết phòng nào theo **địa chỉ máy chủ mà yêu cầu
đi tới** (mỗi card mạng một địa chỉ), nên khách không tự chọn được phòng.
| Đường dẫn | Việc |
|---|---|
| `GET /` và mọi đường dẫn không phải `/api/…` | trang web (SPA), tài nguyên tìm theo `…/assets/…` nên chạy được ở `/s/<id>` |
| `GET /api/info` | phòng + tên host; 404 nếu máy chủ không ở mạng nào |
| `POST /api/join` `{device, name}` | đăng ký thiết bị (tên đã lọc bằng `cleanName`); 403 nếu bị chặn |
| `GET /api/stream?device=` | SSE: `hello`, `message` (có `id`), `members`, `room`, `kicked`. Nối lại tự gửi `Last-Event-ID` để bù tin |
| `POST /api/say` `{device, text}` | gửi tin; 409 chưa vào phòng, 429 gửi dồn dập |
| `POST /api/rename` `{device, name}` | đổi tên |
`device` là mã bí mật do trình duyệt tự sinh (`og-device` trong localStorage); người khác chỉ thấy mã công khai (băm).

## Nhận ra một thiết bị
Host đọc **địa chỉ MAC** của thiết bị từ bảng ARP khi nó vào phòng (`clientMac`), lưu cùng mã trình duyệt và IP.
`deviceKeys()` (`core/shared/lan.ts`) trả các dấu hiệu `d-<mã trình duyệt>` và `m-<MAC>` (không có MAC thì `i-<IP>`);
**hai thiết bị trùng bất kỳ dấu hiệu nào là một máy**. Chặn thiết bị chặn luôn mọi mã trình duyệt cùng MAC.
Mọi thời gian chờ (cooldown) theo thiết bị phải tính trên `deviceKeys`, không chỉ trên mã trình duyệt.
Giới hạn: iPhone/Android có thể xoay địa chỉ Wi‑Fi riêng tư (khi người dùng quên mạng hoặc tắt tính năng), lúc đó MAC đổi.
Mọi `POST` bắt buộc `Content-Type: application/json` và từ chối nếu `Origin` khác địa chỉ máy chủ.

## Dữ liệu
Prisma `ChatRoom`, `ChatMessage` (giữ 500 tin mới nhất mỗi phòng), `ChatDevice`; cài đặt khoá `chat-room-host`
(`LAN_SETTINGS_KEY`): bật/tắt, cổng, tên host. Đúng quy ước đặt tên nên tính vào "Dung lượng mini app".

## Thử
- Luật thuần: `core/shared/lan.ts` (`tests/lan.test.ts`). Máy chủ chạy thật trên cổng loopback với kho trong bộ nhớ:
  `tests/lan-hub.test.ts`. Hub không phụ thuộc Electron nên test không cần mở app.
- Trang web dùng **Tailwind và màu chung với app**: `core/renderer/styles/theme.css` (màu, `.btn`, `.field`), còn
  `web/web.css` chỉ quét thư mục `web/` nên CSS gửi cho điện thoại nhỏ (~14 kB). Thêm kiểu dùng chung thì thêm vào `theme.css`.
- Trang web chỉ có sau `npm run build` (`out/renderer/web.html`); chưa build thì mở địa chỉ sẽ báo thiếu bản web.
- macOS hỏi "cho phép kết nối đến" lần đầu máy chủ mở cổng; phải bấm Cho phép thì thiết bị khác mới vào được.

## Chia sẻ mini app vào phòng
Mini app đưa một phần của mình cho thiết bị khác trong phòng xem/dùng qua link `/s/<id>` (độc lập với link chat).
- **Máy chủ**: `lan.registerShare({ kind, view(ctx), act(ctx, action) })` (gọi trong `background` để link cũ còn dùng được sau khi mở lại app), `lan.shareTo(roomId, { kind, title, key? })` (mỗi lần gọi đăng một thẻ mời kèm ảnh thiệp vào chat; `key` phân biệt nhiều mục cùng loại, ví dụ mỗi giấc mơ một link; chia sẻ lại thì giữ link cũ nhưng vẫn đăng thẻ mới), `lan.unshare(id)`, `lan.shares(kind)`. Từ chối thì `throw new ShareDenied('lời nhắn')` (khách thấy nguyên văn, mã 409).
- **Thiết bị**: `ctx.device.keys` là các dấu hiệu nhận ra máy (mã trình duyệt + MAC/IP). Cooldown, nhật ký phải tính theo các khoá này, không theo phòng hay phiên, để thoát vào lại không đặt lại được.
- **Web**: thêm giao diện ở `src/tools/<mã>/web/` rồi đăng ký `kind` trong `src/tools/web.ts`. Giao diện nhận `ShareViewProps` (view, busy, act). Tailwind chỉ quét `tools/*/web`, nên hình vẽ dùng lại từ app phải thêm `@source` trong `web.css`.
- **Bố cục**: điện thoại là gốc; `Shell` đưa nội dung vào thẻ bo góc trên nền gradient từ `md` trở lên. Dùng `md:`/`lg:` để chia cột, đừng tự đặt `max-w` rồi để nền trắng.
- Ví dụ đầy đủ: Vườn cây (`garden/main/share.ts`, `shared/help.ts`, `web/ShareView.tsx`).
- Cửa sổ chọn phòng: dùng `ShareRooms` (`core/renderer/components/ui/`), dữ liệu `LanShareChoices`. Giao diện web kiểu xem toàn màn hình (không khung chung) thì đăng ký `immersive: true` trong `src/tools/web.ts` (ví dụ trình chiếu truyện của Nhật ký giấc mơ: `dream/web/ShareView.tsx`).
- Chữ trong giao diện (app và web) phải xuống dòng thoải mái, không ép một dòng rồi cắt `…`; cần thì xếp dọc.
- File đi kèm mục chia sẻ (nhạc…): bộ xử lý có `file(ctx, fileId)`, khách tải qua `/api/share/<id>/file/<fileId>`; bộ xử lý phải tự kiểm tra file đó thuộc mục này. Trang web nhận `readFile` trong `ShareViewProps`.
- Khung tin nhắn dùng chung app và web: `core/renderer/chat/Thread.tsx` (gom tin liền nhau, tên đậm, giờ, nhãn ngày, ảnh đại diện) và logic thuần `core/shared/chat.ts`; vùng cuộn `core/renderer/chat/ChatScroll.tsx` (mở ở tin mới nhất, đang ở cuối thì tự theo tin mới, kéo lên đọc tin cũ thì hiện nút mũi tên xuống để về tin mới nhất). Chat mới đừng tự vẽ lại.

## Thiệp chia sẻ (tên app + ảnh xem trước)
Mỗi loại chia sẻ (`kind`) có **một thiệp riêng**, khai ở `core/shared/share-cards.ts` (`SHARE_CARDS`): tên app, mô tả, và ảnh
`src/core/renderer/public/og-<kind>.jpg` (1200×675). Hiện có `room` (link vào phòng), `garden` (Vườn cây), `dream` (Nhật ký giấc mơ).
- **Lời nhắn luôn bắt đầu bằng tên app**: "Vườn cây: Vào tưới giúp mình nhé!", "Nhật ký giấc mơ: <tên truyện>". `lan.shareTo` tự thêm
  (`shareHeadline`), nên mini app chỉ đưa phần sau dấu hai chấm vào `title`. Lời nhắn mặc định của link phòng cũng vậy ("Phòng chat: …").
- Ảnh thiệp đi kèm ở ba chỗ: thẻ mời trong tin nhắn Phòng chat (web `Chat.tsx`, host `RoomPane.tsx`), thiệp khi dán link `/s/<id>` vào ứng dụng
  nhắn tin (`og:title/og:image/og:description` do `hub.withCard` điền theo `kind` của mục), và cửa sổ chọn phòng (`ShareRooms kind="…"`).
- **Thêm mini app có chia sẻ**: (1) thêm một dòng vào `SHARE_CARDS` (khoá = `kind` đăng ký ở `registerShare`); (2) thêm ảnh `og-<kind>.jpg`
  (JPG 1200×675, tỉ lệ 16:9, nén chất lượng ~85 cho dưới 250 kB; cùng phong cách Globe với các thiệp có sẵn); (3) truyền `kind` cho `ShareRooms`.
  Thiếu một trong các bước thì `registerShare` ném lỗi và `tests/conventions.test.ts` đỏ.

## Bảo mật phòng
- Thiết bị mới phải có mã trong link/QR (`?k=…`, `joinKey`); thiết bị đã vào trước đó thì vào lại được. Link mở phòng luôn lấy từ `room.url`, đừng tự ghép (mất mã).
- Server chỉ trả lời khi được gọi bằng địa chỉ IP, `localhost` hay tên `.local`. Đường truyền là HTTP không mã hoá: không gửi mật khẩu hay dữ liệu nhạy cảm qua phòng.
