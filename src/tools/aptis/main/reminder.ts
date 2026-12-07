/** Nhắc học mỗi ngày: hai mốc giờ cố định, chỉ nhắc khi hôm đó chưa học. */
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { startReminder as start } from '../../../core/main/reminder'
import type { BackgroundContext, ToolInstance } from '../../../core/main/tools/types'
import { within } from '../../../core/shared/date'
import { aptis } from '../info'
import { remindLine } from '../shared/globe'
import { dateKey, EMPTY, streak, type Progress } from '../shared/progress'
import { progressSchema } from './schema'

export const SLOTS = [12.5, 20.5] as const
/** Mở máy muộn quá chừng này giờ sau mốc thì thôi, đợi mốc sau. */
const WINDOW = 2

/** Mã của mốc đang cần nhắc, hoặc null. */
export function dueReminder(now: Date, studied: boolean, last: string): string | null {
  if (studied) return null
  const slot = SLOTS.find((from) => within(now, from, from + WINDOW))
  const key = slot && `${dateKey(now)} ${Math.floor(slot)}`
  return key && key !== last ? key : null
}

export function startReminder(context: BackgroundContext): ToolInstance {
  const progress = new SettingsStore<Progress>(aptis.id, progressSchema, EMPTY)
  return start<{ last: string }>(context, {
    key: `${aptis.id}-remind`,
    schema: z.object({ last: z.string() }),
    empty: { last: '' },
    async due({ last }, now) {
      const today = dateKey(now)
      const state = await progress.load()
      const key = dueReminder(now, today in state.days, last)
      if (!key) return null
      return { title: 'Globe nhắc học tiếng Anh', body: remindLine(streak(state.days, today).current, now.getDate() + now.getHours()), sent: { last: key } }
    }
  })
}
