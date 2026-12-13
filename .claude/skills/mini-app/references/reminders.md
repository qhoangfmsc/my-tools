# Thông báo và nhắc giờ

Không tự `new Notification` hay `setInterval`. Khai `background` cho tool rồi dùng khung `startReminder`:
nó chạy từ lúc mở app, nhớ đã nhắc gì (cả sau khi mở lại), bấm thông báo thì mở đúng mini app.

```ts
// main/reminder.ts
import { startReminder as start } from '../../../core/main/reminder'

export function startReminder(context: BackgroundContext): ToolInstance {
  return start<{ last: string }>(context, {
    key: `${info.id}-remind`,                    // khoá lưu sổ đã nhắc
    schema: z.object({ last: z.string() }),
    empty: { last: '' },
    async due(sent, now) {                        // gọi mỗi phút
      const today = dateKey(now)
      if (!within(now, 8, 10) || sent.last === today) return null
      return { title: 'Tên app', body: 'Câu nhắc', sent: { last: today } }
    }
  })
}
// main/index.ts:  export const xMain: MainTool = { info, activate, background: startReminder }
```

## Quy ước
- Phần quyết định "có nhắc không" viết thành hàm thuần nhận `now` để test
  (`dueReminder` của aptis, `dueNotice` của vườn cây).
- Mỗi việc nhắc tối đa một lần mỗi khung giờ; nhiều loại thì cách nhau ≥10 phút; ban đêm im.
- Việc đã làm rồi thì không nhắc.
- `background` phải rất nhẹ: chỉ đọc dữ liệu, không mở tiến trình hay mạng.
  Ngoại lệ đã đồng ý: `job-search` hỏi các trang tuyển dụng **một lần mỗi ngày** (từ 8h sáng) (vài yêu cầu HTTP) trong `due`, mẫu `tools/job-search/main/finder.ts`; `today` đọc 5 nguồn RSS công khai một lần mỗi ngày (`tools/today/main/notice.ts`).
- Thông báo chỉ hiện khi app đang chạy, và bản mới phải được cài.

Mẫu: `tools/aptis/main/reminder.ts` (giờ cố định), `tools/garden/main/reminder.ts` (theo trạng thái).

## Thẻ thông báo trong app (và trên web)
`notify(message, options)` của `BackgroundContext`: **luôn** hiện thẻ trượt từ trên xuống trong app (focus hay không). Thêm **thông báo trên máy**
khi Our World không ở trước (ẩn, thu nhỏ hoặc đang dùng app khác) **và** người dùng đã bật "Thông báo trên máy" ở Cài đặt chung
(`CoreSettings.deviceNotices`, mặc định tắt). Thông báo trên máy (`core/main/notify.ts`) thử thông báo hệ điều hành trước; hệ thống từ chối
(macOS chặn app chưa có chữ ký Apple, lỗi `UNErrorDomain error 1`) thì nhớ lại và dùng cửa sổ thẻ nổi ở góc trên bên phải màn hình
(`core/main/windows/notice-window.ts`, trang `notice.html`). Mini app có thông báo thì khai `notices` trong `ToolInfo`: mở app mà chưa bật
thông báo trên máy thì khung hiện popup mời bật (`components/NoticeOffer.tsx`), bật rồi thì thôi. Tuỳ chọn:
- `chime: true`: kêu tiếng chuông riêng của Our World (`core/renderer/notice/chime.ts`, tự tổng hợp, không cần file; thông báo hệ điều hành thì tắt tiếng hệ thống).
- `tag`: màn hình đang hiện đúng thứ đó thì bỏ qua thẻ. Màn hình báo bằng `useNotices().watch(tag, on)` (nhớ tắt khi rời màn).
- `detail`: bấm thông báo thì mini app nhận lại qua `useCore((s) => s.opened)` (ví dụ mở đúng phòng chat).

Phần giao diện dùng chung ở `core/renderer/notice/`: `notices.ts` (kho `useNotices`: `push`, `close`, `watch`; tối đa `NOTICE_SLOTS` = 2 thẻ,
thẻ cũ bị đẩy lên rồi biến mất, mỗi thẻ tự ẩn sau 5 giây), `NoticeStack.tsx` (đặt một lần mỗi trang), `chime.ts` (`playChime`,
`unlockChime` cho trình duyệt điện thoại phải chạm một lần mới được phát tiếng), `notice.css`.
Tin nhắn dồn tới (nhiều tin một lúc, hoặc tin nhận bù khi nối lại) thì gộp bằng `batchMessages` + `chatNotices` ở `core/shared/chat.ts`:
tối đa 2 tin thì mỗi tin một thẻ, nhiều hơn thì một thẻ "n tin nhắn mới · <tin mới nhất>". Mẫu: `tools/chat-room/main/index.ts` (app),
`core/renderer/web/App.tsx` (web).

## Chạy lại việc người dùng để dành (không phải nhắc giờ)
Mini app chỉ được `activate` khi người dùng mở. Có việc đang chờ chạy (người dùng đã bấm nút) thì trong `background` đọc danh sách,
còn việc thì gọi `wake()` của `BackgroundContext`: app được bật lên ngầm, không hiện màn. Mẫu: `tools/assistant/main/retry.ts`
(chạy lại câu trả lời lỗi khi có lượt, có mạng, máy thức dậy).

