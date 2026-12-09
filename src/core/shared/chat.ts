/** Cách xếp tin nhắn của phòng chat cho dễ nhìn: gom tin liền nhau của một người, chèn ngày, màu ảnh đại diện. Hàm thuần. */
import type { LanMessage } from './lan'

/** Hai tin của cùng một người cách nhau chừng này thì nối liền thành một cụm. */
export const GROUP_GAP_MS = 5 * 60_000

export interface ChatGroup {
  key: string
  from: string
  name: string
  host: boolean
  messages: LanMessage[]
}

export type ChatRow = { type: 'day'; key: string; at: number } | { type: 'group'; key: string; group: ChatGroup }

const startOfDay = (at: number) => {
  const d = new Date(at)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** "Hôm nay", "Hôm qua", hoặc ngày/tháng (thêm năm nếu khác năm nay). */
export function dayLabel(at: number, now: number): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000)
  if (days === 0) return 'Hôm nay'
  if (days === 1) return 'Hôm qua'
  const d = new Date(at)
  const base = `${d.getDate()}/${d.getMonth() + 1}`
  return d.getFullYear() === new Date(now).getFullYear() ? base : `${base}/${d.getFullYear()}`
}

/** Giờ:phút của một tin. */
export const timeLabel = (at: number): string => new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })

/** Dãy dòng để vẽ: nhãn ngày khi sang ngày mới, và các cụm tin của cùng một người liền nhau (tin chia sẻ luôn đứng riêng). */
export function chatRows(messages: LanMessage[]): ChatRow[] {
  const rows: ChatRow[] = []
  let day = ''
  let current: ChatGroup | null = null
  let last: LanMessage | null = null
  for (const m of messages) {
    const key = String(startOfDay(m.at))
    if (key !== day) {
      day = key
      current = null
      rows.push({ type: 'day', key: `d-${key}`, at: m.at })
    }
    const joins = current && last && last.from === m.from && !last.share && !m.share && m.at - last.at < GROUP_GAP_MS
    if (joins && current) current.messages.push(m)
    else {
      current = { key: `g-${m.id}`, from: m.from, name: m.name, host: m.host, messages: [m] }
      rows.push({ type: 'group', key: current.key, group: current })
    }
    last = m
  }
  return rows
}

/** Màu pastel cố định theo tên, để mỗi người luôn một màu. */
export function avatarColor(name: string): { background: string; color: string } {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0
  const hue = hash % 360
  return { background: `hsl(${hue} 70% 88%)`, color: `hsl(${hue} 45% 32%)` }
}

/** Chữ cái đầu của tên (đủ cho tên có dấu và emoji). */
export const initialOf = (name: string): string => [...name.trim()][0]?.toUpperCase() ?? '?'
