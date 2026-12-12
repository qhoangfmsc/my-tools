import { randomUUID } from 'node:crypto'
import { CancelledError, ClaudeProvider } from '../../../core/main/ai/claude'
import { sessionPercentNow } from '../../../core/main/ai/claude-usage'
import { claudeBinary, claudeWorkdir } from '../../../core/main/env'
import { BROKEN, parsePortrait, PORTRAIT_SYSTEM, SYSTEM } from '../shared/story'
import type { Cost, Part, Portrait, Settings } from '../shared/types'
import { images } from './repository'

/** A reply that comes back malformed is usually a one-off slip, so ask once more before giving up. */
async function withRetry<R, T>(ask: () => Promise<R>, parse: (reply: R) => T): Promise<{ reply: R; result: T }> {
  for (let attempt = 1; ; attempt++) {
    const reply = await ask()
    try {
      return { reply, result: parse(reply) }
    } catch (error) {
      if (attempt >= 2 || !(error instanceof Error) || error.message !== BROKEN) throw error
    }
  }
}

/** Only one thing is drawn at a time, each in its own Claude process. */
export function createArtist() {
  let current: ClaudeProvider | null = null
  let cancelled = false
  let busy = false

  /** Reserves a spot for one drawing run, cleaning up the process when done. */
  async function turn<T>(work: (ask: (systemPrompt: string, model: Settings['model'], prompt: string, images: string[], onDelta?: (delta: string) => void) => ReturnType<ClaudeProvider['send']>) => Promise<T>): Promise<T> {
    if (busy) throw new Error('Đang vẽ thứ khác, chờ xong đã')
    busy = true
    cancelled = false
    try {
      return await work((systemPrompt, model, prompt, attached, onDelta = () => {}) => {
        if (cancelled) throw new CancelledError()
        current = new ClaudeProvider(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), model, systemPrompt, persist: false, timeoutMs: 900_000 }))
        return current.send({ appSessionId: randomUUID(), claudeSessionId: null, prompt, images: attached.map((data) => ({ mediaType: 'image/jpeg' as const, data })), onDelta })
      })
    } finally {
      current?.dispose()
      current = null
      busy = false
    }
  }

  return {
    /** `prompt` decides whether to draw the whole part or just a few frames, `parse` reads the matching result. */
    draw<T>(part: Part, prompt: string, parse: (text: string) => T, model: Settings['model'], onPanels: (count: number) => void): Promise<{ result: T; cost: Cost }> {
      return turn(async (ask) => {
        const attached = await Promise.all(part.images.map((i) => images.read(i.id)))
        let written = ''
        let seen = 0
        const run = () => {
          written = ''
          seen = 0
          return ask(SYSTEM, model, prompt, attached, (delta) => {
            written += delta
            const count = written.split('"back"').length - 1
            if (count !== seen) onPanels((seen = count))
          })
        }
        const { reply, result } = await withRetry(run, (r) => parse(r.text))
        const before = reply.sessionPercent
        const after = await sessionPercentNow()
        const session = before === null || after === null ? null : Math.max(0, after - before)
        return { result, cost: { ...reply.usage, session } }
      })
    },
    /** Plain text work with no pictures attached (splitting the plot into parts). */
    write<T>(system: string, prompt: string, parse: (text: string) => T, model: Settings['model']): Promise<T> {
      return turn(async (ask) => (await withRetry(() => ask(system, model, prompt, []), (reply) => parse(reply.text))).result)
    },
    /** Draws a character from an image (`image` is a base64 JPEG). */
    portrait(image: string, note: string, model: Settings['model']): Promise<Portrait> {
      return turn(async (ask) => parsePortrait((await ask(PORTRAIT_SYSTEM, model, JSON.stringify({ note: note }), [image])).text))
    },
    cancel() {
      cancelled = true
      current?.cancel()
    }
  }
}
