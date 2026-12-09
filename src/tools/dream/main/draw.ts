import { randomUUID } from 'node:crypto'
import { CancelledError, ClaudeProvider } from '../../../core/main/ai/claude'
import { claudeBinary, claudeWorkdir } from '../../../core/main/env'
import { SYSTEM } from '../shared/story'
import type { Cost, Part, Settings } from '../shared/types'
import { images } from './repository'

/** Gọi một câu rất ngắn bằng model nhỏ chỉ để máy chủ báo mức dùng hiện tại. */
async function sessionPercentNow(): Promise<number | null> {
  const ai = new ClaudeProvider(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), model: 'haiku', systemPrompt: 'Trả lời đúng một chữ: ok', persist: false, timeoutMs: 30_000 }))
  try {
    return (await ai.send({ appSessionId: randomUUID(), claudeSessionId: null, prompt: 'ok', onDelta: () => {} })).sessionPercent
  } catch {
    return null
  } finally {
    ai.dispose()
  }
}

/** Vẽ từng phần một, mỗi lần một tiến trình Claude riêng. */
export function createArtist() {
  let current: ClaudeProvider | null = null
  let cancelled = false
  let busy = false

  return {
    /** `prompt` quyết định vẽ cả phần hay vài khung, `parse` đọc kết quả tương ứng. */
    async draw<T>(part: Part, prompt: string, parse: (text: string) => T, model: Settings['model'], onPanels: (count: number) => void): Promise<{ result: T; cost: Cost }> {
      if (busy) throw new Error('Đang vẽ một phần khác, chờ xong đã')
      busy = true
      cancelled = false
      try {
        const attached = await Promise.all(part.images.map(async (i) => ({ mediaType: 'image/jpeg' as const, data: await images.read(i.id) })))
        if (cancelled) throw new CancelledError()
        current = new ClaudeProvider(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), model, systemPrompt: SYSTEM, persist: false, timeoutMs: 900_000 }))
        let written = ''
        let seen = 0
        const reply = await current.send({
          appSessionId: randomUUID(), claudeSessionId: null, prompt, images: attached,
          onDelta: (delta) => {
            written += delta
            const count = written.split('"back"').length - 1
            if (count !== seen) onPanels((seen = count))
          }
        })
        const result = parse(reply.text)
        const before = reply.sessionPercent
        const after = await sessionPercentNow()
        const session = before === null || after === null ? null : Math.max(0, after - before)
        return { result, cost: { ...reply.usage, session } }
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
