import { claudeNeed, type ClaudeNeed } from '../../shared/claude-recovery'

const asError = (reason: unknown): Error => (reason instanceof Error ? reason : new Error(String(reason)))

/** How long a failed job waits for the user to fix the problem before it fails with its original error. */
const WAIT_MS = 10 * 60_000
/** A job is retried after a fix at most this many times (a fix that does not hold is reported instead of looping). */
const MAX_FIXES = 3

interface Waiter {
  need: ClaudeNeed
  fixed(): void
  giveUp(): void
}

/**
 * Jobs that fail because the Claude CLI is missing or signed out wait here while the interface shows the matching button.
 * When the user fixes it, every waiting job is retried; closing the card fails them with their own error.
 */
class RecoveryHub {
  private listener: ((need: ClaudeNeed | null) => void) | null = null
  private readonly waiters = new Set<Waiter>()

  /** The interface that shows the button. Without one (tests, no window) a failed job just fails. */
  attach(listener: ((need: ClaudeNeed | null) => void) | null): void {
    this.listener = listener
  }

  wait(need: ClaudeNeed, error: unknown, signal?: AbortSignal): Promise<void> {
    if (!this.listener) return Promise.reject(asError(error))
    if (signal?.aborted) return Promise.reject(signal.reason as Error)
    return new Promise((resolve, reject) => {
      const done = () => {
        clearTimeout(timer)
        signal?.removeEventListener('abort', abort)
        this.waiters.delete(waiter)
        this.announce()
      }
      const abort = () => (done(), reject(signal?.reason as Error))
      const timer = setTimeout(() => (done(), reject(error as Error)), WAIT_MS)
      const waiter: Waiter = { need, fixed: () => (done(), resolve()), giveUp: () => (done(), reject(asError(error))) }
      signal?.addEventListener('abort', abort, { once: true })
      this.waiters.add(waiter)
      this.announce()
    })
  }

  /** The user fixed this problem: every job waiting for it runs again. */
  fixed(need: ClaudeNeed): void {
    for (const waiter of [...this.waiters]) if (waiter.need === need) waiter.fixed()
  }

  /** The user closed the card: waiting jobs fail with their own error. */
  dismiss(): void {
    for (const waiter of [...this.waiters]) waiter.giveUp()
  }

  private announce(): void {
    this.listener?.([...this.waiters].at(-1)?.need ?? null)
  }
}

export const recovery = new RecoveryHub()

/**
 * Runs a job that uses the Claude CLI. If it fails because the CLI is missing or signed out, asks the user for the fix
 * (button in the app) and runs the job again once it is done. Pass a signal to stop waiting when the job is cancelled.
 */
export async function withClaudeRecovery<T>(work: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  for (let fixes = 0; ; fixes++) {
    try {
      return await work()
    } catch (error) {
      const need = claudeNeed(error)
      if (!need || fixes >= MAX_FIXES) throw error
      await recovery.wait(need, error, signal)
    }
  }
}
