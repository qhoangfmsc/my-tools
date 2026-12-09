/**
 * Pots are the second collectible after plants: they have a rarity tier, a level, and from Rare up a unique effect.
 * Only the pot in use gives its effect.
 */
import { BASIC_ODDS, type Odds, type Rarity, rollRarity } from './catalog'

export type PotStat = 'gold' | 'xp' | 'seed' | 'water' | 'gems'

export interface PotInfo {
  rarity: Rarity
  stat?: PotStat
  /** Strength of the effect at level 1 (%). */
  base?: number
}

/** Each pot level adds this much (%). */
const POT_STEP = 0.1

export const POTS: Record<string, PotInfo> = {
  'pot-clay': { rarity: 'common' },
  'pot-mint': { rarity: 'common' },
  'pot-sky': { rarity: 'uncommon' },
  'pot-berry': { rarity: 'uncommon' },
  'pot-melon': { rarity: 'rare', stat: 'seed', base: 4 },
  'pot-barrel': { rarity: 'rare', stat: 'gold', base: 5 },
  'pot-sun': { rarity: 'epic', stat: 'xp', base: 8 },
  'pot-night': { rarity: 'epic', stat: 'water', base: 7 },
  'pot-rainbow': { rarity: 'legend', stat: 'seed', base: 10 },
  'pot-royal': { rarity: 'legend', stat: 'gold', base: 12 },
  'pot-phoenix': { rarity: 'mythic', stat: 'xp', base: 18 },
  'pot-galaxy': { rarity: 'mythic', stat: 'gems', base: 20 }
}

const percent = (value: number) => `${value.toLocaleString('vi-VN')}%`

const POT_STATS: Record<PotStat, { icon: string; text: (value: number) => string }> = {
  gold: { icon: '🪙', text: (v) => `+${percent(v)} vàng khi thu hoạch` },
  xp: { icon: '⭐', text: (v) => `+${percent(v)} kinh nghiệm` },
  seed: { icon: '🌱', text: (v) => `+${percent(v)} cơ hội rơi hạt` },
  water: { icon: '💧', text: (v) => `Chờ tưới ngắn hơn ${percent(v)}` },
  gems: { icon: '💎', text: (v) => `${percent(v)} được gấp đôi kim cương` }
}

/** Owning a pot the first time is level 1; level 2 needs 2 more copies, level 3 needs 3 more, and so on. */
export function potLevel(copies: number) {
  let level = copies > 0 ? 1 : 0
  let into = Math.max(0, copies - 1)
  while (level && into >= level + 1) into -= ++level
  return { level, into, need: level + 1 }
}

/** Effect strength (%) of a pot when you have `copies` of it; 0 if the pot has no effect. */
export function potPower(id: string, copies: number): number {
  const base = POTS[id]?.base
  // Rounds a decimal so 5 + 0.1 × 2 does not become 5.200000000000001.
  return base ? Math.round((base + POT_STEP * Math.max(0, potLevel(copies).level - 1)) * 10) / 10 : 0
}

export const potEffect = (id: string, copies: number) => {
  const stat = POTS[id]?.stat
  return stat ? POT_STATS[stat].text(potPower(id, copies)) : null
}

export function pickPot(rarity: Rarity, random: () => number): string {
  const kinds = Object.keys(POTS).filter((id) => POTS[id]!.rarity === rarity)
  return kinds[Math.floor(random() * kinds.length)]!
}

/** A random pot: pick the tier by odds, then pick evenly among pots of the same tier. */
export function rollPot(random: () => number, odds: Odds = BASIC_ODDS): string {
  return pickPot(rollRarity(random, odds), random)
}
