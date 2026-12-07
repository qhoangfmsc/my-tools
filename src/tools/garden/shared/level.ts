/**
 * Kinh nghiệm và bảng kỹ năng. Mỗi lần lên cấp tự mở một kỹ năng theo vòng lặp, mãi mãi.
 * Kỹ năng kiểu tỉ lệ có trần, đầy thì rút khỏi vòng; kỹ năng kiểu quà và cộng thêm thì không giới hạn.
 */
import type { Reward } from './attendance'

export type Skill = 'water' | 'luck' | 'gems' | 'xp'

/** Kim cương tặng mỗi lần mở kỹ năng quà. */
export const LEVEL_GEMS = 10
/** Kinh nghiệm cộng thêm mỗi lần thu hoạch, cho mỗi cấp kỹ năng học hỏi. */
export const XP_BONUS = 2

export const SKILLS: Record<Skill, { icon: string; name: string; detail: string; max: number }> = {
  water: { icon: '💧', name: 'Tưới nhanh', detail: 'Chờ tưới ngắn hơn 1%', max: 30 },
  luck: { icon: '🍀', name: 'May mắn', detail: 'Vòng quay dễ trúng quà xịn hơn', max: 20 },
  gems: { icon: '💎', name: 'Quà kim cương', detail: `Tặng ngay ${LEVEL_GEMS} kim cương`, max: Infinity },
  xp: { icon: '⭐', name: 'Học hỏi', detail: `Thu hoạch thêm ${XP_BONUS} kinh nghiệm`, max: Infinity }
}

const CYCLE: readonly Skill[] = ['water', 'luck', 'gems', 'water', 'xp']

/** Quà đi kèm mỗi lần lên cấp: thường là hạt, cấp chẵn 5 được chậu Rare, chẵn 10 được chậu Epic. */
export const levelGift = (level: number): Reward =>
  level % 10 === 0 ? { pot: 'epic' } : level % 5 === 0 ? { pot: 'rare' } : { seed: 'any' }

/** Kinh nghiệm cần để từ cấp này lên cấp kế; tăng dần rồi giữ nguyên để lúc nào cũng lên được. */
export const xpFor = (level: number) => Math.min(40 + (level - 1) * 10, 400)

export function levelOf(xp: number) {
  let level = 1
  let into = xp
  while (into >= xpFor(level)) into -= xpFor(level++)
  return { level, into, need: xpFor(level) }
}

/** Các kỹ năng đã mở khi đạt `level`; phần tử đầu là của cấp 2. */
export function skillsUpTo(level: number): Skill[] {
  const skills: Skill[] = []
  const count: Record<Skill, number> = { water: 0, luck: 0, gems: 0, xp: 0 }
  for (let turn = 0; skills.length < level - 1; turn++) {
    const skill = CYCLE[turn % CYCLE.length]!
    if (count[skill] >= SKILLS[skill].max) continue
    count[skill]++
    skills.push(skill)
  }
  return skills
}

/** Mỗi kỹ năng đang ở bậc mấy. */
export function perksOf(xp: number): Record<Skill, number> {
  const perks: Record<Skill, number> = { water: 0, luck: 0, gems: 0, xp: 0 }
  for (const skill of skillsUpTo(levelOf(xp).level)) perks[skill]++
  return perks
}
