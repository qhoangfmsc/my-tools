/**
 * Điểm danh theo chu kỳ 28 ngày, tính từ lần điểm danh đầu. Có hai bảng: tuần (7 ô) và tháng (28 ô).
 * Ô được lấp lần lượt theo số lần điểm danh, không theo ngày trên lịch: lỡ ngày 5 thì lần điểm danh
 * ngày 6 lấp ô 5, còn ô 6 phải điểm danh bù.
 */
import type { Rarity } from './catalog'
import { daysBetween } from '../../../core/shared/date'

export const MONTH_DAYS = 28
export const WEEK_DAYS = 7
export const MAKEUP_COST = 50

/** `seed`, `pot`: 'any' là quay theo tỉ lệ thường, còn lại là chắc chắn đúng bậc đó. Không bao giờ quá Epic. */
export interface Reward { gold?: number; gems?: number; fertilizer?: number; seed?: Rarity | 'any'; pot?: Rarity | 'any' }

/** Ngày nào cũng có vàng kèm hạt hoặc chậu; kim cương và hàng hiếm hơn ở các mốc 7 ngày. */
export const WEEK_REWARDS: readonly Reward[] = [
  { gold: 60, seed: 'any' }, { gold: 70, pot: 'any' }, { gold: 90, seed: 'any' }, { gold: 80, pot: 'any' },
  { gold: 100, seed: 'any' }, { gold: 150, pot: 'any' }, { gold: 200, gems: 15, seed: 'rare', pot: 'rare' }
]

/** Quà các mốc 7, 14, 21, 28 của bảng tháng. */
const SPECIAL: readonly Reward[] = [
  { gems: 20, seed: 'rare', pot: 'rare' }, { gems: 30, seed: 'epic', pot: 'rare' },
  { gold: 300, gems: 40, pot: 'epic' }, { gems: 60, seed: 'epic', pot: 'epic' }
]
const DAILY: readonly Reward[] = [{ gold: 40 }, { seed: 'any' }, { gold: 60 }, { gold: 40, fertilizer: 1 }, { pot: 'any' }, { gold: 80 }]

export const MONTH_REWARDS: readonly Reward[] = Array.from({ length: MONTH_DAYS }, (_, i) =>
  (i + 1) % WEEK_DAYS === 0 ? SPECIAL[Math.floor(i / WEEK_DAYS)]! : DAILY[i % WEEK_DAYS]!
)

export interface Attendance {
  /** Ngày đầu của chu kỳ đang chạy. */
  start: string
  /** Ngày điểm danh gần nhất. */
  last: string
  /** Số ô đã lấp của bảng tháng. */
  month: number
  /** Bảng tuần: tuần thứ mấy trong chu kỳ (0–3) và số ô đã lấp. */
  week: { index: number; count: number }
}

export const NO_ATTENDANCE: Attendance = { start: '', last: '', month: 0, week: { index: 0, count: 0 } }

/** Tình hình điểm danh nhìn từ ngày `today`. Hết 28 ngày thì chu kỳ mới bắt đầu. */
export function cycleOf(attendance: Attendance, today: string) {
  const passed = attendance.start ? daysBetween(attendance.start, today) : -1
  const running = passed >= 0 && passed < MONTH_DAYS
  const day = running ? passed + 1 : 1
  const week = Math.floor((day - 1) / WEEK_DAYS)
  const month = running ? attendance.month : 0
  const checked = attendance.last === today
  return {
    start: running ? attendance.start : today,
    /** Hôm nay là ngày thứ mấy của chu kỳ (1–28). */
    day,
    week,
    month,
    weekCount: running && attendance.week.index === week ? attendance.week.count : 0,
    checked,
    /** Số ngày đã lỡ, còn điểm danh bù được. */
    missed: Math.max(0, day - month - (checked ? 0 : 1))
  }
}

/** Lấp thêm một ô ở mỗi bảng còn chỗ, trả về quà của các ô đó. */
export function stamp(attendance: Attendance, today: string, fill: { week: boolean; month: boolean }) {
  const cycle = cycleOf(attendance, today)
  const rewards: Reward[] = []
  let { month, weekCount } = cycle
  if (fill.week && weekCount < WEEK_DAYS) rewards.push(WEEK_REWARDS[weekCount++]!)
  if (fill.month && month < MONTH_DAYS) rewards.push(MONTH_REWARDS[month++]!)
  return { attendance: { start: cycle.start, last: today, month, week: { index: cycle.week, count: weekCount } }, rewards }
}
