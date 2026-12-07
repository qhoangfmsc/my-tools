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
- Thông báo chỉ hiện khi app đang chạy, và bản mới phải được cài.

Mẫu: `tools/aptis/main/reminder.ts` (giờ cố định), `tools/garden/main/reminder.ts` (theo trạng thái).
