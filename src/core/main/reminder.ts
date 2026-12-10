/**
 * Shared reminder framework: periodic checks, remembers what was reminded (even across app restarts), clicking the notification
 * opens the right mini app. A mini app only writes the `due` function: whether a reminder is needed now and what to say.
 */
import type { z } from 'zod'
import { SettingsStore } from './database/settings-store'
import type { BackgroundContext, ToolInstance } from './tools/types'

export interface Notice<Sent> {
  title: string
  body: string
  /** The reminded ledger after sending this one. */
  sent: Sent
}

export function startReminder<Sent extends object>({ notify }: BackgroundContext, { key, schema, empty, due, first = 20_000, every = 60_000 }: {
  /** Key storing the reminded ledger, convention `<tool id>-remind`. */
  key: string
  schema: z.ZodObject<z.ZodRawShape>
  empty: Sent
  due(sent: Sent, now: Date): Promise<Notice<Sent> | null>
  /** Delay of the first check after the app opens and the interval between checks (ms). */
  first?: number
  every?: number
}): ToolInstance {
  const log = new SettingsStore<Sent>(key, schema, empty)
  const check = async () => {
    const notice = await due(await log.load(), new Date())
    if (!notice) return
    // Write the ledger first: if sending fails, so be it, better than repeating the reminder every minute.
    await log.update(notice.sent)
    notify({ title: notice.title, body: notice.body }, { chime: true })
  }
  const run = () => void check().catch((error) => console.error(`Could not send reminder (${key})`, error))
  const start = setTimeout(run, first)
  const timer = setInterval(run, every)
  return {
    dispose() {
      clearTimeout(start)
      clearInterval(timer)
    }
  }
}
