/** Nhắc học mỗi ngày: hai mốc giờ cố định, chỉ nhắc khi hôm đó chưa học. */
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import type { BackgroundContext, ToolInstance } from '../../../core/main/tools/types'
import { aptis } from '../info'
import { remindLine } from '../shared/globe'
import { dateKey, EMPTY, streak, type Progress } from '../shared/progress'
import { progressSchema } from './schema'

export const SLOTS = [[12, 30], [20, 30]] as const
/** Mở máy muộn quá chừng này phút sau mốc thì thôi, đợi mốc sau. */
const WINDOW = 120

/** Mã của mốc đang cần nhắc, hoặc null. */
export function dueReminder(now: Date, studied: boolean, last: string): string | null {
  if (studied) return null
  const minutes = now.getHours() * 60 + now.getMinutes()
  const slot = SLOTS.find(([h, m]) => minutes >= h * 60 + m && minutes < h * 60 + m + WINDOW)
  const key = slot && `${dateKey(now)} ${slot[0]}`
  return key && key !== last ? key : null
}

export function startReminder({ notify }: BackgroundContext): ToolInstance {
  const progress = new SettingsStore<Progress>(aptis.id, progressSchema, EMPTY)
  const sent = new SettingsStore<{ last: string }>(`${aptis.id}-remind`, z.object({ last: z.string() }), { last: '' })
  const check = async () => {
    const now = new Date()
    const today = dateKey(now)
    const state = await progress.load()
    const key = dueReminder(now, today in state.days, (await sent.load()).last)
    if (!key) return
    await sent.update({ last: key })
    notify({ title: 'Globe nhắc học tiếng Anh', body: remindLine(streak(state.days, today).current, now.getDate() + now.getHours()) })
  }
  const run = () => void check().catch((error) => console.error('Không nhắc học được', error))
  const first = setTimeout(run, 20_000)
  const timer = setInterval(run, 60_000)
  return {
    dispose() {
      clearTimeout(first)
      clearInterval(timer)
    }
  }
}
