/** How the chat room's messages are laid out for readability: group consecutive messages of one person, insert dates, avatar colours. Pure functions. */
import { LAN_LIMITS, type LanMessage } from './lan'

/** Two messages from the same person this far apart are joined into one cluster. */
export const GROUP_GAP_MS = 5 * 60_000

interface ChatGroup {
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

/** "Today", "Yesterday", or day/month (with the year added if not this year). */
export function dayLabel(at: number, now: number): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000)
  if (days === 0) return 'Hôm nay'
  if (days === 1) return 'Hôm qua'
  const d = new Date(at)
  const base = `${d.getDate()}/${d.getMonth() + 1}`
  return d.getFullYear() === new Date(now).getFullYear() ? base : `${base}/${d.getFullYear()}`
}

/** Hour:minute of a message. */
export const timeLabel = (at: number): string => new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })

/** Rows to draw: a date label when a new day starts, and clusters of consecutive messages from one person (shared messages always stand alone). */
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

/** Pastel colour fixed by name, so each person always has one colour. */
export function avatarColor(name: string): { background: string; color: string } {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0
  const hue = hash % 360
  return { background: `hsl(${hue} 70% 88%)`, color: `hsl(${hue} 45% 32%)` }
}

/** First letter of the name (works for accented names and emoji). */
export const initialOf = (name: string): string => [...name.trim()][0]?.toUpperCase() ?? '?'

/** Merges two message lists by id, keeping order; keeps only the newest part. */
export function mergeMessages(a: LanMessage[], b: LanMessage[]): LanMessage[] {
  const byId = new Map<number, LanMessage>()
  for (const message of [...a, ...b]) byId.set(message.id, message)
  return [...byId.values()].sort((x, y) => x.id - y.id).slice(-LAN_LIMITS.history)
}

// ---- New-message notices ----

/** At most this many notices are shown at once; a newer one pushes the oldest out. */
export const NOTICE_SLOTS = 2
/** Messages arriving within this window are announced together (a burst, or missed messages after reconnecting). */
export const NOTICE_BATCH_MS = 800

export interface ChatNotice {
  roomId: string
  title: string
  body: string
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

/**
 * Notices for a batch of new messages, per room: up to `NOTICE_SLOTS` messages each get their own notice ("Name: text");
 * more than that becomes one summary ("n new messages", with the latest one) so nothing is silently dropped.
 * `roomName` adds the room to the title (the host has several rooms); without it the title is just the sender.
 */
export function chatNotices(messages: LanMessage[], roomName?: (roomId: string) => string): ChatNotice[] {
  const byRoom = new Map<string, LanMessage[]>()
  for (const message of messages) byRoom.set(message.roomId, [...(byRoom.get(message.roomId) ?? []), message])
  return [...byRoom].flatMap(([roomId, list]) => {
    const room = roomName?.(roomId)
    if (list.length <= NOTICE_SLOTS) return list.map((m) => ({ roomId, title: room ? `${m.name} · ${room}` : m.name, body: clip(m.text, 140) }))
    const last = list.at(-1)!
    return [{ roomId, title: room ?? 'Phòng chat', body: `${list.length} tin nhắn mới · ${last.name}: ${clip(last.text, 80)}` }]
  })
}

/** Collects messages for `wait` ms after the first one arrives, then hands the whole batch over at once. */
export function batchMessages(flush: (messages: LanMessage[]) => void, wait = NOTICE_BATCH_MS) {
  let pending: LanMessage[] = []
  let timer: ReturnType<typeof setTimeout> | null = null
  return {
    add(messages: LanMessage[]) {
      if (messages.length === 0) return
      pending.push(...messages)
      timer ??= setTimeout(() => {
        const batch = pending
        pending = []
        timer = null
        flush(batch)
      }, wait)
    },
    dispose() {
      if (timer) clearTimeout(timer)
      timer = null
      pending = []
    }
  }
}
