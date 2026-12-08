import { z } from 'zod'
import { decorById, PACKS, speciesById } from '../shared/catalog'
import { MAX_BAG } from '../shared/game'
import { POTS } from '../shared/pots'
import { cityById, HERE } from '../shared/weather'

const species = z.string().refine((id) => speciesById.has(id), 'Không có loại cây này')
const decor = z.string().refine((id) => decorById.has(id), 'Không có món này')
const pot = z.string().refine((id) => id in POTS, 'Không có chậu này')
const city = z.string().refine((id) => id === HERE || cityById.has(id), 'Không có thành phố này')
const count = z.number().int().min(0)
const time = z.number().min(0)

export const gardenSchema = z.object({
  started: z.boolean(),
  since: time,
  plant: z.object({ species, planted: time, bonus: time, watered: time }).nullable(),
  bag: z.array(species).max(MAX_BAG),
  picked: species.nullable(),
  album: z.record(species, z.object({ grown: count, traded: count })),
  gold: count,
  gems: count,
  fertilizer: count,
  xp: count,
  attendance: z.object({ start: z.string().max(10), last: z.string().max(10), month: count, week: z.object({ index: count, count }) }),
  spun: time,
  owned: z.array(decor),
  pots: z.record(pot, count),
  decor: z.object({ pot: decor, wall: decor, floor: decor, lamp: decor, pet: decor, corner: decor }),
  city,
  spot: z.object({ name: z.string().max(60), lat: z.number(), lon: z.number() }).nullable(),
  // Khoá là mã thành tựu; để chuỗi tự do, đổi danh sách thành tựu không làm mất dữ liệu vườn.
  quests: z.record(z.string(), z.object({ have: count, done: count })),
  loot: z.object({
    from: z.enum(['start', 'harvest', 'checkin', 'wheel', 'pack', 'trade', 'pot', 'goal']),
    gold: count, gems: count, fertilizer: count, seeds: z.array(species), slice: count.nullable(),
    xp: count, level: count.nullable(), skills: z.array(z.enum(['water', 'luck', 'gems', 'xp'])), pots: z.array(pot)
  }).nullable()
})

/** Thao tác giao diện được phép gửi (không gồm `start` và `spot`). */
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('water') }),
  z.object({ type: z.literal('fertilize') }),
  z.object({ type: z.literal('harvest') }),
  z.object({ type: z.literal('sow') }),
  z.object({ type: z.literal('pick'), species }),
  z.object({ type: z.literal('trade'), species }),
  z.object({ type: z.literal('checkin') }),
  z.object({ type: z.literal('makeup') }),
  z.object({ type: z.literal('spin') }),
  z.object({ type: z.literal('buyPack'), id: z.enum(PACKS.map((p) => p.id) as [string, ...string[]]) }),
  z.object({ type: z.literal('buyFertilizer') }),
  z.object({ type: z.literal('buyDecor'), id: decor }),
  z.object({ type: z.literal('equip'), id: decor }),
  z.object({ type: z.literal('claim'), quest: z.string().max(40) }),
  z.object({ type: z.literal('city'), city }),
  z.object({ type: z.literal('reset') })
])
