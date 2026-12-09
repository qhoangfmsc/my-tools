/**
 * Garden notifications: dry soil, a morning and an evening visit, not checked in yet.
 * Only one is sent at a time and at least 10 minutes apart, silent at night.
 */
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { startReminder as start } from '../../../core/main/reminder'
import type { BackgroundContext, ToolInstance } from '../../../core/main/tools/types'
import { garden } from '../info'
import { decorById } from '../shared/catalog'
import { dateKey, within } from '../../../core/shared/date'
import { EMPTY, growMs, isRipe, waterCut, type Garden } from '../shared/game'
import { createOptions } from './options'
import { gardenSchema } from './schema'

const MINUTE = 60_000
/** Only remind once the soil has been dry this long: while playing it has already been watered. */
const DRY_FOR = 10 * MINUTE
const WATER_EVERY = 45 * MINUTE
const GAP = 10 * MINUTE
/** Time window (from, to) of each reminder. */
const HOURS = { morning: [7, 10], evening: [18, 21], checkin: [12, 22], water: [7, 22] } as const

export interface Sent {
  morning: string
  evening: string
  checkin: string
  /** The dry spell already reminded: the latest sowing and watering. */
  dry: string
  /** The time of the latest watering reminder, and of the latest reminder of any kind (ms). */
  water: number
  last: number
}

export const NONE: Sent = { morning: '', evening: '', checkin: '', dry: '', water: 0, last: 0 }
const sentSchema = z.object({ morning: z.string(), evening: z.string(), checkin: z.string(), dry: z.string(), water: z.number(), last: z.number() })

const LINES = {
  morning: 'Chào buổi sáng! Ra thăm cây với em một chút đi.',
  evening: 'Chiều rồi, ghé xem hôm nay cây lớn tới đâu nha.',
  checkin: 'Quà điểm danh hôm nay chưa ai lụm kìa!',
  water: 'Đất khô rang rồi chủ ơi, tưới cây đi!'
}
export type Kind = keyof typeof LINES

/** The reminder to send right now, with the new sent-ledger; `null` means nothing. */
export function dueNotice(state: Garden, sent: Sent, now: number): { kind: Kind; sent: Sent } | null {
  if (!state.started || now - sent.last < GAP) return null
  const today = dateKey(new Date(now))
  const open = (kind: Kind) => within(new Date(now), HOURS[kind][0], HOURS[kind][1])
  const send = (kind: Kind, mark: Partial<Sent>) => ({ kind, sent: { ...sent, ...mark, last: now } })

  for (const kind of ['morning', 'evening'] as const) {
    if (open(kind) && sent[kind] !== today) return send(kind, { [kind]: today })
  }
  if (open('checkin') && sent.checkin !== today && state.attendance.last !== today) {
    return send('checkin', { checkin: today })
  }
  const { plant } = state
  if (!open('water') || !plant || isRipe(plant, now)) return null
  const cooldown = (growMs(plant.species) / 5) * (1 - waterCut(state) / 100)
  const drySince = plant.watered ? plant.watered + cooldown : plant.planted
  const spell = `${plant.planted}:${plant.watered}`
  if (now - drySince < DRY_FOR || spell === sent.dry || now - sent.water < WATER_EVERY) return null
  return send('water', { dry: spell, water: now })
}

export function startReminder(context: BackgroundContext): ToolInstance {
  // Only reads the garden; the sent-ledger lives under its own key.
  const store = new SettingsStore<Garden>(garden.id, gardenSchema, EMPTY)
  const options = createOptions()
  return start<Sent>(context, {
    key: `${garden.id}-remind`,
    schema: sentSchema,
    empty: NONE,
    first: 30_000,
    async due(sent, now) {
      if (!(await options.load()).notify) return null
      const state = await store.load()
      const notice = dueNotice(state, sent, now.getTime())
      // The pet is the one that speaks up.
      return notice && { title: `${decorById.get(state.decor.pet)?.name ?? garden.name} ở Vườn cây`, body: LINES[notice.kind], sent: notice.sent }
    }
  })
}
