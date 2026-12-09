import { dateKey, within } from '../../../core/shared/date'

/** Sổ đã báo: lần báo nóng gần nhất (ms) và ngày đã báo đầy ổ. */
export interface Sent {
  heat: number
  disk: string
}

export const NONE: Sent = { heat: 0, disk: '' }

export const FULL_DISK = 95
/** Đã báo nóng thì chừng này mili giây sau mới báo lại. */
export const HEAT_EVERY = 60 * 60_000

export interface Snapshot {
  /** % tốc độ CPU còn lại (100 = bình thường); null nếu không biết. */
  speedLimit: number | null
  /** % ổ chính đã dùng. */
  diskUsed: number
}

/** Có cần báo gì lúc này không. Nóng báo ngay (tối đa mỗi giờ một lần); đầy ổ báo ban ngày, mỗi ngày một lần. */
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
