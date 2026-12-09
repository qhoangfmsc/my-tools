/**
 * Check-in on a 28-day cycle, counted from the first check-in. Two boards: week (7 cells) and month (28 cells).
 * Cells are filled in turn by check-in count, not by calendar day: missing day 5 means the check-in
 * on day 6 fills cell 5, and cell 6 needs a make-up check-in.
 */
import type { Rarity } from './catalog'
import { daysBetween } from '../../../core/shared/date'

export const MONTH_DAYS = 28
export const WEEK_DAYS = 7
export const MAKEUP_COST = 50

/** `seed`, `pot`: 'any' rolls by the normal odds, otherwise guaranteed exactly that tier. Never beyond Epic. */
export interface Reward { gold?: number; gems?: number; fertilizer?: number; seed?: Rarity | 'any'; pot?: Rarity | 'any' }

/** Every day gives gold plus a seed or pot; diamonds and rarer goods come at the 7-day marks. */
export const WEEK_REWARDS: readonly Reward[] = [
  { gold: 60, seed: 'any' }, { gold: 70, pot: 'any' }, { gold: 90, seed: 'any' }, { gold: 80, pot: 'any' },
  { gold: 100, seed: 'any' }, { gold: 150, pot: 'any' }, { gold: 200, gems: 15, seed: 'rare', pot: 'rare' }
]

/** Gifts at marks 7, 14, 21, 28 of the month board. */
const SPECIAL: readonly Reward[] = [
  { gems: 20, seed: 'rare', pot: 'rare' }, { gems: 30, seed: 'epic', pot: 'rare' },
  { gold: 300, gems: 40, pot: 'epic' }, { gems: 60, seed: 'epic', pot: 'epic' }
]
const DAILY: readonly Reward[] = [{ gold: 40 }, { seed: 'any' }, { gold: 60 }, { gold: 40, fertilizer: 1 }, { pot: 'any' }, { gold: 80 }]

export const MONTH_REWARDS: readonly Reward[] = Array.from({ length: MONTH_DAYS }, (_, i) =>
  (i + 1) % WEEK_DAYS === 0 ? SPECIAL[Math.floor(i / WEEK_DAYS)]! : DAILY[i % WEEK_DAYS]!
)

export interface Attendance {
  /** First day of the cycle in progress. */
  start: string
  /** The latest check-in day. */
  last: string
  /** Number of filled cells of the month board. */
  month: number
  /** Week board: which week of the cycle (0–3) and the number of filled cells. */
  week: { index: number; count: number }
}

export const NO_ATTENDANCE: Attendance = { start: '', last: '', month: 0, week: { index: 0, count: 0 } }

/** Check-in status viewed from the day `today`. After 28 days a new cycle starts. */
export function cycleOf(attendance: Attendance, today: string) {
  const passed = attendance.start ? daysBetween(attendance.start, today) : -1
  const running = passed >= 0 && passed < MONTH_DAYS
  const day = running ? passed + 1 : 1
  const week = Math.floor((day - 1) / WEEK_DAYS)
  const month = running ? attendance.month : 0
  const checked = attendance.last === today
  return {
    start: running ? attendance.start : today,
    /** Which day of the cycle today is (1–28). */
    day,
    week,
    month,
    weekCount: running && attendance.week.index === week ? attendance.week.count : 0,
    checked,
    /** Number of days missed, still makeable with a make-up check-in. */
    missed: Math.max(0, day - month - (checked ? 0 : 1))
  }
}

/** Fills one more cell on each board with room, returning the gifts of those cells. */
export function stamp(attendance: Attendance, today: string, fill: { week: boolean; month: boolean }) {
  const cycle = cycleOf(attendance, today)
  const rewards: Reward[] = []
  let { month, weekCount } = cycle
  if (fill.week && weekCount < WEEK_DAYS) rewards.push(WEEK_REWARDS[weekCount++]!)
  if (fill.month && month < MONTH_DAYS) rewards.push(MONTH_REWARDS[month++]!)
  return { attendance: { start: cycle.start, last: today, month, week: { index: cycle.week, count: weekCount } }, rewards }
}
