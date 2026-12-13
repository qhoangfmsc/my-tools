/**
 * The replies waiting to run again by themselves. Only the ones the user asked for are here; the list is saved, so it goes on
 * after the app or the computer restarts.
 */
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { assistant } from '../info'
import { afterFailure, armed, LIMIT_WAIT_MS } from '../shared/retry'
import type { MessageStatus, Retry } from '../shared/types'

/** How often the list is looked at. */
const TICK_MS = 30_000
/** After the computer wakes or the app starts, the network gets this long to come back. */
const WAKE_MS = 5_000

type Saved = { items: Retry[] }
const schema = z.object({
  items: z.array(z.object({ chatId: z.string(), limit: z.boolean(), tries: z.number(), nextAt: z.string(), note: z.string() }))
})

export const retryStore = () => new SettingsStore<Saved>(`${assistant.id}-retries`, schema, { items: [] })

export interface RetryDeps {
  /** Runs the chat's failed reply again; false when there is nothing left to run. */
  resume(chatId: string): Promise<boolean>
  isRunning(chatId: string): boolean
  /** What is used up in the Claude plan, in words for the user; null when nothing is (or it cannot be told). */
  usedUp(): Promise<string | null>
  online(): boolean
  changed(items: Retry[]): void
  now(): Date
}

export class Retries {
  private items: Retry[] = []
  /** The looks at the list, one after another. */
  private looking: Promise<void> = Promise.resolve()
  private readonly timer: NodeJS.Timeout
  private soon: NodeJS.Timeout | undefined

  constructor(private readonly store: ReturnType<typeof retryStore>, private readonly deps: RetryDeps) {
    this.timer = setInterval(() => void this.tick(), TICK_MS)
  }

  async load(): Promise<void> {
    this.items = (await this.store.load()).items
  }

  list(): Retry[] {
    return this.items
  }

  /** The user's button: waits for its turn, and tries right now when nothing is in the way. */
  async arm(chatId: string, error: string): Promise<void> {
    await this.set([...this.items.filter((r) => r.chatId !== chatId), armed(chatId, error, this.deps.now())])
    void this.tick()
  }

  async cancel(chatId: string): Promise<void> {
    if (this.has(chatId)) await this.set(this.items.filter((r) => r.chatId !== chatId))
  }

  /** A reply of this chat ended. `again`: it stays in the list; `gave-up`: it failed too often; null: it was not waiting. */
  async settle(chatId: string, status: MessageStatus, error: string): Promise<'again' | 'gave-up' | null> {
    const retry = this.items.find((r) => r.chatId === chatId)
    if (!retry) return null
    const next = status === 'error' ? afterFailure(retry, error, this.deps.now()) : null
    if (!next) {
      await this.cancel(chatId)
      // The next one in line need not wait for the timer.
      this.later(1000)
      return status === 'error' ? 'gave-up' : null
    }
    await this.set(this.items.map((r) => {
      if (r.chatId === chatId) return next
      // A limit holds for every chat: the others wait as long, rather than failing one by one.
      return next.limit ? { ...r, limit: true, nextAt: next.nextAt } : r
    }))
    return 'again'
  }

  /** The computer woke or the app started: what is waiting is tried without sitting out its delay. */
  async wake(): Promise<void> {
    if (!this.items.length) return
    const now = this.deps.now().toISOString()
    await this.set(this.items.map((r) => ({ ...r, nextAt: now })))
    this.later(WAKE_MS)
  }

  /** Looks at the list after any look already under way, so a button pressed meanwhile is not lost. */
  tick(): Promise<void> {
    this.looking = this.looking.then(() => this.look()).catch((error: unknown) => console.error('Could not look at the waiting replies', error))
    return this.looking
  }

  private async look(): Promise<void> {
    const now = this.deps.now().getTime()
    const due = this.items.filter((r) => Date.parse(r.nextAt) <= now)
    try {
      // One at a time, so a plan that just came back is not spent on all of them at once.
      if (!due.length || this.items.some((r) => this.deps.isRunning(r.chatId)) || !this.deps.online()) return
      const next = due[0]!
      if (next.limit) {
        const used = await this.deps.usedUp()
        if (used) return await this.postpone(due, used, LIMIT_WAIT_MS)
      }
      // It may have been cancelled while the usage was read.
      if (this.has(next.chatId) && !(await this.deps.resume(next.chatId))) await this.cancel(next.chatId)
    } catch (error) {
      console.error('Could not run a waiting reply', error)
      await this.postpone(due, (error as Error).message, TICK_MS)
    }
  }

  dispose(): void {
    clearInterval(this.timer)
    clearTimeout(this.soon)
  }

  private has(chatId: string) {
    return this.items.some((r) => r.chatId === chatId)
  }

  private later(ms: number) {
    clearTimeout(this.soon)
    this.soon = setTimeout(() => void this.tick(), ms)
  }

  private async postpone(which: Retry[], note: string, ms: number) {
    const ids = new Set(which.map((r) => r.chatId))
    const nextAt = new Date(this.deps.now().getTime() + ms).toISOString()
    await this.set(this.items.map((r) => (ids.has(r.chatId) ? { ...r, nextAt, note } : r)))
  }

  private async set(items: Retry[]) {
    this.items = items
    this.deps.changed(items)
    await this.store.update({ items })
  }
}
