/** Converts data from the old way of playing (pick plants, grow by day) to the current way, keeping the wealth already earned. */
import { decorById, DEFAULT_DECOR, speciesById, type DecorKind } from '../shared/catalog'
import { EMPTY, type Garden } from '../shared/game'
import { POTS } from '../shared/pots'

interface Old {
  plant?: { species: string; planted?: string } | null
  collection?: { species: string }[]
  seeds?: Record<string, number>
  decor?: Record<string, string>
  owned?: string[]
  gold?: number
  gems?: number
  fertilizer?: number
  attendance?: Garden['attendance']
  city?: string
  spot?: Garden['spot']
}

/** The old version has no `album`. */
export const isOld = (value: unknown): value is Old => typeof value === 'object' && value !== null && !('album' in value)

/**
 * The catalogue of decor items may change: drop items that no longer exist, an empty slot uses an available item.
 * Pots used to sit together in `owned`, now they are counted separately in `pots`.
 */
export function tidyDecor(saved: { decor?: Record<string, string>; owned?: string[]; pots?: Record<string, number> }) {
  const decor = Object.fromEntries(Object.entries(DEFAULT_DECOR).map(([kind, fallback]) => {
    const id = saved.decor?.[kind]
    return [kind, id && decorById.get(id)?.kind === kind ? id : fallback]
  })) as Record<DecorKind, string>
  const owned = (saved.owned ?? []).filter((id) => decorById.has(id))
  const pots = Object.fromEntries(Object.entries(saved.pots ?? {}).filter(([id]) => id in POTS))
  for (const id of owned) if (id in POTS) pots[id] ??= 1
  return { decor, owned: owned.filter((id) => !(id in POTS)), pots }
}

/** Earlier data did not record the start date: take the oldest mark remaining. */
export function sinceOf(saved: { plant?: { planted?: number | string } | null; attendance?: { start?: string } }, now: number): number {
  const marks = [saved.plant?.planted, saved.attendance?.start]
    .map((mark) => (typeof mark === 'string' && mark ? new Date(`${mark}T00:00:00`).getTime() : Number(mark)))
    .filter((time) => time > 0)
  return Math.min(now, ...marks)
}

export function upgrade(old: Old, now: number): Garden {
  const album: Garden['album'] = {}
  for (const { species } of old.collection ?? []) {
    if (speciesById.has(species)) album[species] = { grown: (album[species]?.grown ?? 0) + 1, traded: 0 }
  }
  const species = old.plant?.species
  return {
    ...EMPTY,
    started: true,
    since: sinceOf(old, now),
    // The plant being grown is kept, timing restarts from the beginning.
    plant: species && speciesById.has(species) ? { species, planted: now, bonus: 0, watered: 0 } : null,
    bag: Object.entries(old.seeds ?? {}).flatMap(([id, count]) => (speciesById.has(id) ? Array<string>(count).fill(id) : [])),
    album,
    gold: old.gold ?? 0,
    gems: old.gems ?? 0,
    fertilizer: old.fertilizer ?? 0,
    attendance: old.attendance ?? EMPTY.attendance,
    ...tidyDecor(old),
    city: old.city ?? EMPTY.city,
    spot: old.spot ?? null
  }
}
