import { randomUUID } from 'node:crypto'
import { CancelledError, ClaudeProvider } from '../../../core/main/ai/claude'
import { claudeUsage } from '../../../core/main/ai/claude-usage'
import { claudeBinary, claudeWorkdir } from '../../../core/main/env'
import { parseStory, promptFor, SYSTEM, type Story } from '../shared/story'
import type { Cost, Dream, Part, Role, Settings } from '../shared/types'
import { images } from './repository'

const sessionPercent = () => claudeUsage(claudeBinary(), claudeWorkdir()).then((w) => w[0]?.percent ?? null, () => null)

/** Vẽ từng phần một, mỗi lần một tiến trình Claude riêng. */
export function createArtist() {
  let current: ClaudeProvider | null = null
  let cancelled = false
  let busy = false

  return {
    async draw(dream: Dream, part: Part, fix: string, mine: Role[], model: Settings['model'], onPanels: (count: number) => void): Promise<{ story: Story; cost: Cost }> {
      if (busy) throw new Error('Đang vẽ một phần khác, chờ xong đã')
      busy = true
      cancelled = false
      try {
        const attached = await Promise.all(part.images.map(async (i) => ({ mediaType: 'image/jpeg' as const, data: await images.read(i.id) })))
        const before = await sessionPercent()
        if (cancelled) throw new CancelledError()
        current = new ClaudeProvider(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), model, systemPrompt: SYSTEM, persist: false, timeoutMs: 900_000 }))
        let written = ''
        let seen = 0
        const reply = await current.send({
          appSessionId: randomUUID(), claudeSessionId: null, prompt: promptFor(dream, part, fix, mine), images: attached,
          onDelta: (delta) => {
            written += delta
            const count = written.split('"back"').length - 1
            if (count !== seen) onPanels((seen = count))
          }
        })
        const story = parseStory(reply.text)
        const after = await sessionPercent()
        const percent = before === null || after === null ? null : Math.max(0, after - before)
        return { story, cost: { ...reply.usage, percent } }
      } finally {
        current?.dispose()
        current = null
        busy = false
      }
    },
    cancel() {
      cancelled = true
      current?.cancel()
    }
  }
}
