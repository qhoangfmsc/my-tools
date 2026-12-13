/** When a failed reply the user asked to run again by itself is tried, and what Claude is told then. */
import type { Retry } from './types'

/** A plan limit or a busy server: waiting fixes it, so these tries are not counted against giving up. */
const LIMIT = /(usage|session|weekly|5-hour) limit|hit your [\w -]*limit|rate.?limit|overloaded|\b429\b|\b529\b/i
/** How long until the usage is looked at again while a limit holds. */
export const LIMIT_WAIT_MS = 5 * 60_000
/** Minutes to wait after the first, second… failure of another kind; the last one repeats. */
const DELAYS = [1, 5, 15, 30]
const MAX_TRIES = 12

/** The error a reply gets when the app closed while it was being written. */
export const INTERRUPTED = 'Bị ngắt vì app đóng giữa chừng. Bấm "Tự động chạy khi có thể" để chạy tiếp.'

export const armed = (chatId: string, error: string, now: Date): Retry =>
  ({ chatId, limit: LIMIT.test(error), tries: 0, nextAt: now.toISOString(), note: '' })

/** The wait after another failure; null when it has failed so often that it is given up. */
export function afterFailure(retry: Retry, error: string, now: Date): Retry | null {
  const limit = LIMIT.test(error)
  const tries = limit ? retry.tries : retry.tries + 1
  if (tries >= MAX_TRIES) return null
  const wait = limit ? LIMIT_WAIT_MS : DELAYS[Math.min(tries, DELAYS.length) - 1]! * 60_000
  return { ...retry, limit, tries, nextAt: new Date(now.getTime() + wait).toISOString(), note: error.slice(0, 300) }
}

/** The text of a message as Claude gets it. */
export const promptOf = (files: string[], text: string) => [...files.map((path) => `Attached file: ${path}`), text].filter(Boolean).join('\n')

/** What goes to Claude on the automatic run: the request again, with a warning when part of it was already carried out. */
export const retryPrompt = (prompt: string, partly: boolean) => !partly ? prompt
  : `The reply to the request below was cut off by an error before it finished. Some steps may already be done: check the current state first, do not repeat them, then finish the request.\n\n${prompt}`
