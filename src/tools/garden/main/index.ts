import { z } from 'zod'
import { db } from '../../../core/main/database/client'
import { SettingsStore } from '../../../core/main/database/settings-store'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { garden } from '../info'
import { EMPTY, reduce, type Action, type Garden } from '../shared/game'
import { placeOf } from '../shared/weather'
import { locate } from './location'
import { startReminder } from './reminder'
import { actionSchema, gardenSchema } from './schema'
import { isOld, sinceOf, tidyDecor, upgrade } from './upgrade'
import { createWeather } from './weather'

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

async function activate(tool: ToolContext): Promise<ToolInstance> {
  await upgradeSaved()
  const store = new SettingsStore<Garden>(garden.id, gardenSchema, EMPTY)
  await store.load()
  const weather = createWeather()
  const { handle } = tool.ipc

  // Ghi lần lượt: hai thao tác sát nhau không được đè mất của nhau.
  let queue: Promise<unknown> = Promise.resolve()
  const apply = (action: Action) => {
    const result = queue.then(() => store.update(reduce(store.current, action, { now: Date.now(), random: Math.random })))
    queue = result.catch(() => {})
    return result
  }
  // Người mới được tặng cây đầu tiên.
  handle('state:get', [], () => (store.current.started ? { ...store.current, loot: null } : apply({ type: 'start' })))
  handle('state:act', [actionSchema], apply)
  handle('location:use', [], async () => apply({ type: 'spot', spot: await locate() }))
  handle('weather:get', [z.boolean()], (fresh) => weather(placeOf(store.current.city, store.current.spot), fresh))

  return { dispose() {} }
}

export const gardenMain: MainTool = { info: garden, activate, background: startReminder }
