/**
 * Khung nhắc việc dùng chung: kiểm tra định kỳ, nhớ đã nhắc gì (qua cả lần mở lại app), bấm thông báo
 * thì mở đúng mini app. Mini app chỉ viết hàm `due`: lúc này có cần nhắc không, nhắc câu gì.
 */
import type { z } from 'zod'
import { SettingsStore } from './database/settings-store'
import type { BackgroundContext, ToolInstance } from './tools/types'

export interface Notice<Sent> {
  title: string
  body: string
  /** Sổ đã nhắc sau khi gửi cái này. */
  sent: Sent
}

export function startReminder<Sent extends object>({ notify }: BackgroundContext, { key, schema, empty, due, first = 20_000, every = 60_000 }: {
  /** Khoá lưu sổ đã nhắc, quy ước `<mã tool>-remind`. */
  key: string
  schema: z.ZodObject<z.ZodRawShape>
  empty: Sent
  due(sent: Sent, now: Date): Promise<Notice<Sent> | null>
  /** Lần kiểm đầu sau khi mở app và khoảng cách giữa các lần (ms). */
  first?: number
  every?: number
}): ToolInstance {
  const log = new SettingsStore<Sent>(key, schema, empty)
  const check = async () => {
    const notice = await due(await log.load(), new Date())
    if (!notice) return
    // Ghi sổ trước: gửi lỗi thì thôi, còn hơn nhắc lặp mỗi phút.
    await log.update(notice.sent)
    notify({ title: notice.title, body: notice.body })
  }
  const run = () => void check().catch((error) => console.error(`Không nhắc được (${key})`, error))
  const start = setTimeout(run, first)
  const timer = setInterval(run, every)
  return {
    dispose() {
      clearTimeout(start)
      clearInterval(timer)
    }
  }
}
