import { randomUUID } from 'node:crypto'
import { CancelledError, ClaudeProvider } from '../../../core/main/ai/claude'
import { claudeBinary, claudeWorkdir } from '../../../core/main/env'
import { parsePortrait, PORTRAIT_SYSTEM, SYSTEM } from '../shared/story'
import type { Cost, Part, Portrait, Settings } from '../shared/types'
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

/** Mỗi lúc chỉ vẽ một thứ, mỗi lần một tiến trình Claude riêng. */
export function createArtist() {
  let current: ClaudeProvider | null = null
  let cancelled = false
  let busy = false

  /** Giữ chỗ cho một lượt vẽ, dọn tiến trình khi xong. */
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
    /** `prompt` quyết định vẽ cả phần hay vài khung, `parse` đọc kết quả tương ứng. */
    draw<T>(part: Part, prompt: string, parse: (text: string) => T, model: Settings['model'], onPanels: (count: number) => void): Promise<{ result: T; cost: Cost }> {
      return turn(async (ask) => {
        const attached = await Promise.all(part.images.map((i) => images.read(i.id)))
        let written = ''
        let seen = 0
        const reply = await ask(SYSTEM, model, prompt, attached, (delta) => {
          written += delta
          const count = written.split('"back"').length - 1
          if (count !== seen) onPanels((seen = count))
        })
        const result = parse(reply.text)
        const before = reply.sessionPercent
        const after = await sessionPercentNow()
        const session = before === null || after === null ? null : Math.max(0, after - before)
        return { result, cost: { ...reply.usage, session } }
      })
    },
    /** Vẽ một nhân vật theo ảnh (`image` là JPEG dạng base64). */
    portrait(image: string, note: string, model: Settings['model']): Promise<Portrait> {
      return turn(async (ask) => parsePortrait((await ask(PORTRAIT_SYSTEM, model, JSON.stringify({ ghiChu: note }), [image])).text))
    },
    cancel() {
      cancelled = true
      current?.cancel()
    }
  }
}
