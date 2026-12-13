import { z } from 'zod'
import { APP_LOCK, MIN_PASSWORD, SESSIONS, type LockOptions, type LockState, type Session } from '../../shared/lock'
import { hashPassword, matches, type PasswordHash } from './password'

export const sessionSchema = z.custom<Session>((v) => SESSIONS.some((s) => s.value === v), 'Thời gian phiên không hợp lệ')

export interface LockData {
  password: PasswordHash | null
  tools: Record<string, LockOptions>
  failures: number
  blockedUntil: number
}

export const lockSchema = z.object({
  password: z.object({ salt: z.string(), hash: z.string() }).nullable(),
  tools: z.record(z.string(), z.object({ session: sessionSchema })),
  failures: z.number(),
  blockedUntil: z.number()
})

export const EMPTY_LOCK: LockData = { password: null, tools: {}, failures: 0, blockedUntil: 0 }

export interface LockStorage {
  current: LockData
  update(patch: Partial<LockData>): Promise<unknown>
}

const FREE_ATTEMPTS = 5
/** When the machine sleeps or the screen locks, sessions this many minutes or shorter get locked. */
const SENSITIVE_MINUTES = 5

/** What sleep or a locked screen closes: the app itself whatever its session, and tools with short sessions. */
export const closedBySleep = (id: string, session: Session) => id === APP_LOCK || (session >= 0 && session <= SENSITIVE_MINUTES)

export class LockService {
  /** Open sessions: tool id → last use. Memory only, so quitting the app locks again. */
  private readonly used = new Map<string, number>()

  constructor(private readonly store: LockStorage, private readonly now: () => number = Date.now) {}

  isLocked(id: string): boolean {
    const tool = this.store.current.tools[id]
    if (!tool) return false
    const used = this.used.get(id)
    if (used === undefined) return true
    return tool.session > 0 && this.now() - used >= tool.session * 60_000
  }

  state(): LockState {
    const { password, tools } = this.store.current
    return {
      hasPassword: password !== null,
      tools: Object.fromEntries(Object.entries(tools).map(([id, t]) => [id, { session: t.session, unlocked: !this.isLocked(id) }]))
    }
  }

  /** Sets the lock or changes options. The first time, this password becomes the shared password. */
  async set(id: string, password: string, options: LockOptions): Promise<void> {
    if (this.store.current.password) await this.check(password)
    else await this.save(password)
    // Whoever just typed the password stays in: locking the whole app under their hands would only be in the way.
    if (id === APP_LOCK) this.used.set(id, this.now())
    else this.used.delete(id)
    await this.store.update({ tools: { ...this.store.current.tools, [id]: { session: options.session } } })
  }

  async remove(id: string, password: string): Promise<void> {
    await this.check(password)
    const { [id]: _, ...tools } = this.store.current.tools
    this.used.delete(id)
    await this.store.update({ tools })
  }

  async unlock(id: string, password: string): Promise<void> {
    await this.check(password)
    this.used.set(id, this.now())
  }

  /** The user is still working in the tool: extend the session's deadline. */
  touch(id: string): void {
    if (!this.isLocked(id) && this.used.has(id)) this.used.set(id, this.now())
  }

  /** Locks the tools matching the condition; empty means lock all. */
  lock(which: (id: string, session: Session) => boolean = () => true): void {
    for (const [id, tool] of Object.entries(this.store.current.tools)) {
      if (which(id, tool.session)) this.used.delete(id)
    }
  }

  /** Forgot password: only call after the machine's owner has been verified. Every tool gets locked. */
  async reset(next: string): Promise<void> {
    await this.save(next)
    await this.store.update({ failures: 0, blockedUntil: 0 })
    this.lock()
  }

  private async save(password: string) {
    if (password.length < MIN_PASSWORD) throw new Error(`Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự`)
    await this.store.update({ password: await hashPassword(password) })
  }

  private async check(password: string) {
    const { password: stored, blockedUntil } = this.store.current
    if (!stored) throw new Error('Chưa đặt mật khẩu, hãy đặt mật khẩu trước')
    const wait = Math.ceil((blockedUntil - this.now()) / 1000)
    if (wait > 0) throw new Error(`Nhập sai quá nhiều lần, thử lại sau ${wait} giây`)
    // Count before comparing, so rapid-fire guessing cannot get around it.
    const failures = this.store.current.failures + 1
    const delay = failures < FREE_ATTEMPTS ? 0 : Math.min(900, 30 * 2 ** (failures - FREE_ATTEMPTS))
    await this.store.update({ failures, blockedUntil: delay ? this.now() + delay * 1000 : 0 })
    if (!(await matches(password, stored))) throw new Error(delay ? `Sai mật khẩu. Đợi ${delay} giây rồi thử lại` : 'Sai mật khẩu')
    await this.store.update({ failures: 0, blockedUntil: 0 })
  }
}
