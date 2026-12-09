import { dateKey, within } from '../../../core/shared/date'

/** Ledger of what was already alerted: the latest heat alert (ms) and the day a full-disk alert was made. */
export interface Sent {
  heat: number
  disk: string
}

export const NONE: Sent = { heat: 0, disk: '' }

const FULL_DISK = 95
/** After a heat alert, wait this many milliseconds before alerting again. */
const HEAT_EVERY = 60 * 60_000

export interface Snapshot {
  /** % of CPU speed left (100 = normal); null if unknown. */
  speedLimit: number | null
  /** % of the main disk used. */
  diskUsed: number
}

/** Whether anything needs alerting right now. Heat alerts at once (at most once an hour); a full disk alerts in the daytime, once a day. */
export function dueAlert({ speedLimit, diskUsed }: Snapshot, sent: Sent, now: Date): { title: string; body: string; sent: Sent } | null {
  if (speedLimit !== null && speedLimit < 100 && now.getTime() - sent.heat >= HEAT_EVERY) {
    return { title: 'Máy tính đang nóng', body: `Máy đã tự hạ tốc độ CPU còn ${speedLimit}%. Thử tắt bớt app nặng hoặc để máy nghỉ một lát.`, sent: { ...sent, heat: now.getTime() } }
  }
  const today = dateKey(now)
  if (diskUsed >= FULL_DISK && sent.disk !== today && within(now, 8, 22)) {
    return { title: 'Ổ đĩa gần đầy', body: `Ổ chính đã dùng ${diskUsed}%. Nên dọn bớt file để máy chạy ổn.`, sent: { ...sent, disk: today } }
  }
  return null
}
