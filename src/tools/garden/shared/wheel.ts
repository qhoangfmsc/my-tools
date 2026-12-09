/**
 * Lucky wheel: cells are drawn equally, the chance of hitting each cell differs and changes with the luck skill.
 * This is the ONLY place that yields Legend and Mythic plants and pots.
 */
export interface Slice {
  /** Basis points (1/10000) chance of hitting without luck; all cells add up to 10000. */
  weight: number
  /** Each luck level adds or removes this many basis points. */
  luck: number
  gold?: number
  gems?: number
  fertilizer?: number
  /** 'any' is the normal tier (Common to Epic), rolled at the normal odds. */
  seed?: 'any' | 'legend' | 'mythic'
  pot?: 'any' | 'legend' | 'mythic'
}

/** Arranged by position on the wheel, precious cells interleaved. Luck takes from the low-gold cells and splits among the great ones. */
export const SLICES: readonly Slice[] = [
  { weight: 2800, luck: -66, gold: 30 },
  { weight: 2000, luck: 0, seed: 'any' },
  { weight: 100, luck: 10, pot: 'legend' },
  { weight: 900, luck: 20, gems: 5 },
  { weight: 1680, luck: 0, pot: 'any' },
  { weight: 10, luck: 3, seed: 'mythic' },
  { weight: 1200, luck: 20, gold: 150 },
  { weight: 100, luck: 10, seed: 'legend' },
  { weight: 1200, luck: 0, fertilizer: 1 },
  { weight: 10, luck: 3, pot: 'mythic' }
]

export const weightOf = (slice: Slice, luck: number) => slice.weight + slice.luck * luck

export function rollSlice(random: () => number, luck = 0): number {
  let left = random() * 10000
  const index = SLICES.findIndex((slice) => (left -= weightOf(slice, luck)) < 0)
  return Math.max(0, index)
}

/** One free spin comes around this often. */
export const FREE_SPIN_MS = 4 * 60 * 60_000
export const SPIN_COST = 100

export const freeSpinIn = (lastFree: number, now: number) => Math.max(0, lastFree + FREE_SPIN_MS - now)
