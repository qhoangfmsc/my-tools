import { ordered } from '../shared/demo'
import type { Rule } from '../shared/types'

export type Mouth = 0 | 1 | 2

/** Độ nhạy 0–100 đổi ra ngưỡng âm lượng (RMS). */
export const threshold = (sensitivity: number) => 0.004 + 0.12 * (1 - sensitivity / 100) ** 2

/** Vị trí 0–100 trên thanh âm lượng đổi ra RMS, và ngược lại. */
export const meterLevel = (position: number) => 0.2 * (position / 100) ** 2
export const meterPosition = (level: number) => Math.min(100, Math.sqrt(level / 0.2) * 100)

/** Các mốc xếp tăng dần, kèm ngưỡng RMS; mốc nào cũng phải cao hơn ngưỡng bắt đầu nói. */
export function limits(sensitivity: number, rules: Rule[]) {
  const talk = threshold(sensitivity)
  return { talk, steps: ordered(rules).map((rule) => ({ rule, limit: Math.max(meterLevel(rule.at), talk * 1.2) })) }
}

/** Phải to liền chừng này mới tính, để tiếng gõ phím hay ho không làm đổi mặt. */
const ATTACK_MS = 60

/** Trả về quy tắc cao nhất đang có hiệu lực. */
export function createReaction() {
  const tiers = new Map<string, { since: number | null; until: number }>()
  return (level: number, steps: { rule: Rule; limit: number }[], linger: number, now: number): Rule | null => {
    let active: Rule | null = null
    for (const { rule, limit } of steps) {
      const tier = tiers.get(rule.id) ?? { since: null, until: -Infinity }
      tiers.set(rule.id, tier)
      tier.since = level > limit ? (tier.since ?? now) : null
      if (tier.since !== null && now - tier.since >= ATTACK_MS) tier.until = now + linger
      if (now < tier.until) active = rule
    }
    return active
  }
}

/** Giữ miệng thêm chừng này sau tiếng cuối, để không giật giữa các âm tiết. */
const HOLD_MS = 140
const STEP_MS = 95
const SOFT: Mouth[] = [1, 2, 1, 0]
const LOUD: Mouth[] = [2, 2, 1, 2]

export function createMouth() {
  let heardAt = -Infinity
  let loud = false
  return (level: number, limit: number, now: number): { talking: boolean; mouth: Mouth } => {
    if (level > limit) {
      heardAt = now
      loud = level > limit * 3
    }
    const talking = now - heardAt < HOLD_MS
    return { talking, mouth: talking ? (loud ? LOUD : SOFT)[Math.floor(now / STEP_MS) % 4]! : 0 }
  }
}
