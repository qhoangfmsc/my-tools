/**
 * Experience and the skill table. Each level-up unlocks a skill in a loop, forever.
 * Rate-type skills have a cap and leave the loop once full; gift-type and additive skills are unlimited.
 */
import type { Reward } from './attendance'

export type Skill = 'water' | 'luck' | 'gems' | 'xp'

/** Diamonds given each time a gift skill is unlocked. */
export const LEVEL_GEMS = 10
/** Extra experience per harvest, for each level of the learning skill. */
export const XP_BONUS = 2

export const SKILLS: Record<Skill, { icon: string; name: string; detail: string; max: number }> = {
  water: { icon: '💧', name: 'Tưới nhanh', detail: 'Chờ tưới ngắn hơn 1%', max: 30 },
  luck: { icon: '🍀', name: 'May mắn', detail: 'Vòng quay dễ trúng quà xịn hơn', max: 20 },
  gems: { icon: '💎', name: 'Quà kim cương', detail: `Tặng ngay ${LEVEL_GEMS} kim cương`, max: Infinity },
  xp: { icon: '⭐', name: 'Học hỏi', detail: `Thu hoạch thêm ${XP_BONUS} kinh nghiệm`, max: Infinity }
}

const CYCLE: readonly Skill[] = ['water', 'luck', 'gems', 'water', 'xp']

/** Gift with every level-up: usually seeds, every 5th level gives a Rare pot, every 10th an Epic pot. */
export const levelGift = (level: number): Reward =>
  level % 10 === 0 ? { pot: 'epic' } : level % 5 === 0 ? { pot: 'rare' } : { seed: 'any' }

/** Experience needed to go from this level to the next; increases then stays flat so a level-up is always possible. */
export const xpFor = (level: number) => Math.min(40 + (level - 1) * 10, 400)

export function levelOf(xp: number) {
  let level = 1
  let into = xp
  while (into >= xpFor(level)) into -= xpFor(level++)
  return { level, into, need: xpFor(level) }
}

/** Skills unlocked when reaching `level`; the first element is level 2's. */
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

/** Which tier each skill is at. */
export function perksOf(xp: number): Record<Skill, number> {
  const perks: Record<Skill, number> = { water: 0, luck: 0, gems: 0, xp: 0 }
  for (const skill of skillsUpTo(levelOf(xp).level)) perks[skill]++
  return perks
}
