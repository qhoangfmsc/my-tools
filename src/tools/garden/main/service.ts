/** Một chỗ duy nhất giữ và ghi vườn, để cửa sổ chính và widget không đè mất của nhau. */
import { db } from '../../../core/main/database/client'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { garden } from '../info'
import { EMPTY, reduce, type Action, type Garden } from '../shared/game'
import { placeOf, type Forecast } from '../shared/weather'
import { gardenSchema } from './schema'
import { isOld, sinceOf, tidyDecor, upgrade } from './upgrade'
import { createWeather } from './weather'

/** Nơi vừa làm thay đổi vườn (khách tưới hộ qua link chia sẻ là `guest`): các nơi còn lại cần được báo. */
export type Source = 'app' | 'widget' | 'guest'

export interface GardenService {
  readonly current: Garden
  apply(action: Action, from: Source): Promise<Garden>
  weather(fresh: boolean): Promise<Forecast>
  subscribe(listener: (state: Garden, from: Source) => void): () => void
}

/**
 * Phải đổi trước khi `load`: dữ liệu cũ không khớp schema sẽ bị coi như chưa có gì.
 * Quà đang khoe (`loot`) chỉ là tạm nên bỏ luôn, khỏi vướng khi cấu trúc của nó đổi.
 */
async function upgradeSaved() {
  const saved = (await db().appSetting.findUnique({ where: { key: garden.id } }))?.value
  if (typeof saved !== 'object' || saved === null) return
  const current = saved as Partial<Garden>
  const value = isOld(saved) ? upgrade(saved, Date.now()) : { ...saved, ...tidyDecor(current), since: current.since || sinceOf(current, Date.now()), loot: null }
  await db().appSetting.update({ where: { key: garden.id }, data: { value: value as object } })
}

async function create(): Promise<GardenService> {
  await upgradeSaved()
  const store = new SettingsStore<Garden>(garden.id, gardenSchema, EMPTY)
  await store.load()
  const forecast = createWeather()
  const listeners = new Set<(state: Garden, from: Source) => void>()
  // Ghi lần lượt: hai thao tác sát nhau không được đè mất của nhau.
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
