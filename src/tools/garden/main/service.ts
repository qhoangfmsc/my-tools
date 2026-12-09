/** The single place that holds and writes the garden, so the main window and the widget do not overwrite each other. */
import type { Prisma } from '@prisma/client'
import { db } from '../../../core/main/database/client'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { garden } from '../info'
import { EMPTY, reduce, type Action, type Garden } from '../shared/game'
import { placeOf, type Forecast } from '../shared/weather'
import { gardenSchema } from './schema'
import { isOld, sinceOf, tidyDecor, upgrade } from './upgrade'
import { createWeather } from './weather'

/** Where the garden was just changed (a guest watering via the share link is `guest`): the other places need to be told. */
type Source = 'app' | 'widget' | 'guest'

export interface GardenService {
  readonly current: Garden
  apply(action: Action, from: Source): Promise<Garden>
  weather(fresh: boolean): Promise<Forecast>
  subscribe(listener: (state: Garden, from: Source) => void): () => void
}

/**
 * Must change before `load`: old data not matching the schema is treated as nonexistent.
 * The gift being shown (`loot`) is only temporary so drop it entirely, avoiding trouble when its structure changes.
 */
async function upgradeSaved() {
  const saved = (await db().appSetting.findUnique({ where: { key: garden.id } }))?.value
  if (typeof saved !== 'object' || saved === null) return
  const current = saved as Partial<Garden>
  const value = isOld(saved) ? upgrade(saved, Date.now()) : { ...saved, ...tidyDecor(current), since: current.since || sinceOf(current, Date.now()), loot: null }
  await db().appSetting.update({ where: { key: garden.id }, data: { value: value as Prisma.InputJsonObject } })
}

async function create(): Promise<GardenService> {
  await upgradeSaved()
  const store = new SettingsStore<Garden>(garden.id, gardenSchema, EMPTY)
  await store.load()
  const forecast = createWeather()
  const listeners = new Set<(state: Garden, from: Source) => void>()
  // Write one after another: two close actions must not overwrite each other.
  let queue: Promise<unknown> = Promise.resolve()
  return {
    get current() {
      return store.current
    },
    apply(action, from) {
      const result = queue.then(async () => {
        const next = await store.update(reduce(store.current, action, { now: Date.now(), random: Math.random }))
        listeners.forEach((listener) => listener(next, from))
        return next
      })
      queue = result.catch(() => {})
      return result
    },
    weather: (fresh) => forecast(placeOf(store.current.city, store.current.spot), fresh),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
  }
}

let service: Promise<GardenService> | undefined
export const gardenService = (): Promise<GardenService> => (service ??= create().catch((error) => {
  service = undefined
  throw error
}))
