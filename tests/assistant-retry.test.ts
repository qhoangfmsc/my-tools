import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { PictureStore } from '../src/tools/assistant/main/pictures'
import { Retries, type RetryDeps, type retryStore } from '../src/tools/assistant/main/retry'
import { afterFailure, armed, retryPrompt } from '../src/tools/assistant/shared/retry'
import type { Retry } from '../src/tools/assistant/shared/types'
import { pan, zoomAt } from '../src/core/renderer/components/ui/zoom'
import { usedUp } from '../src/core/shared/claude-usage'

vi.mock('electron', () => ({ app: { getPath: () => tmpdir() } }))

const NOON = new Date('2026-12-13T12:00:00Z')
const minutes = (retry: Retry) => (Date.parse(retry.nextAt) - NOON.getTime()) / 60_000

describe('assistant: when a failed reply is run again', () => {
  it('waits longer after each failure and gives up in the end, but never because of a plan limit', () => {
    let retry = armed('c', 'Claude: Internal server error', NOON)
    const waits = []
    for (;;) {
      const next = afterFailure(retry, 'Claude: Internal server error', NOON)
      if (!next) break
      waits.push(minutes(next))
      retry = next
    }
    expect(waits.slice(0, 5)).toEqual([1, 5, 15, 30, 30])
    expect(waits).toHaveLength(11)
    const limited = afterFailure(retry, "Claude: You've hit your session limit · resets 3pm", NOON)!
    expect(limited).toMatchObject({ limit: true, tries: retry.tries })
    expect(minutes(limited)).toBe(5)
    expect(armed('c', 'Claude: maximum context limit reached', NOON).limit).toBe(false)
  })

  it('warns Claude not to repeat steps when part of the reply was carried out', () => {
    expect(retryPrompt('fix it', false)).toBe('fix it')
    expect(retryPrompt('fix it', true)).toMatch(/do not repeat them[\s\S]*fix it$/)
  })

  it('tells a used up plan window from a free one or one model only', () => {
    const at = (label: string, percent: number) => [{ label, percent, resets: '' }]
    expect(usedUp(at('Phiên 5 giờ', 100))).toBeTruthy()
    expect(usedUp(at('Phiên 5 giờ', 99))).toBeUndefined()
    expect(usedUp(at('Tuần (Opus)', 100))).toBeUndefined()
  })
})

/** The list of waiting replies with a fake chat service, clock and store. */
function setup(patch: Partial<RetryDeps> = {}) {
  let now = NOON
  let saved: { items: Retry[] } = { items: [] }
  const store = {
    load: () => Promise.resolve(saved),
    update: (next: { items: Retry[] }) => Promise.resolve((saved = next))
  } as unknown as ReturnType<typeof retryStore>
  const resumed: string[] = []
  const deps: RetryDeps = {
    resume: (chatId) => (resumed.push(chatId), Promise.resolve(true)),
    isRunning: () => false,
    usedUp: () => Promise.resolve(null),
    online: () => true,
    changed: () => {},
    now: () => now,
    ...patch
  }
  return { retries: new Retries(store, deps), resumed, later: (ms: number) => (now = new Date(now.getTime() + ms)), saved: () => saved.items }
}

describe('assistant: the waiting replies', () => {
  const made: Retries[] = []
  const make = (patch?: Partial<RetryDeps>) => {
    const s = setup(patch)
    made.push(s.retries)
    return s
  }
  afterAll(() => made.forEach((r) => r.dispose()))

  it('runs what was asked right away, keeps it saved until it succeeds', async () => {
    const { retries, resumed, saved } = make()
    await retries.tick()
    expect(resumed).toEqual([])
    await retries.arm('a', 'Claude: oops')
    await retries.tick()
    expect(resumed[0]).toBe('a')
    expect(saved()).toHaveLength(1)
    expect(await retries.settle('a', 'done', '')).toBeNull()
    expect(saved()).toEqual([])
  })

  it('does not send while the plan is used up or the machine is offline', async () => {
    let used: string | null = 'Hết lượt'
    let online = true
    const { retries, resumed, later } = make({ usedUp: () => Promise.resolve(used), online: () => online })
    await retries.arm('a', 'Claude: usage limit reached')
    await vi.waitFor(() => expect(retries.list()[0]!.note).toBe('Hết lượt'))
    expect(resumed).toEqual([])
    used = null
    online = false
    later(6 * 60_000)
    await retries.tick()
    expect(resumed).toEqual([])
    online = true
    await retries.tick()
    expect(resumed).toEqual(['a'])
  })

  it('holds the others back on a limit, and forgets what the user cancels or what is gone', async () => {
    const { retries } = make({ resume: () => Promise.resolve(false), online: () => false })
    await retries.arm('a', 'Claude: oops')
    await retries.arm('b', 'Claude: oops')
    expect(await retries.settle('a', 'error', 'Claude: usage limit reached')).toBe('again')
    expect(retries.list().map((r) => [r.chatId, r.limit])).toEqual([['a', true], ['b', true]])
    await retries.cancel('a')
    expect(await retries.settle('a', 'error', 'x')).toBeNull()
    expect(retries.list().map((r) => r.chatId)).toEqual(['b'])
  })

  it('drops a chat with nothing left to run', async () => {
    const { retries } = make({ resume: () => Promise.resolve(false) })
    await retries.arm('a', 'Claude: oops')
    await vi.waitFor(() => expect(retries.list()).toEqual([]))
  })
})

describe('assistant: kept pictures', () => {
  const root = mkdtempSync(join(tmpdir(), 'pictures-'))
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('keeps the sharp copy, reads it back and removes it with its chat', async () => {
    const store = new PictureStore(root)
    const name = await store.save('chat', { mediaType: 'image/png', data: 'c21hbGw=', thumb: '', view: 'bGFyZ2U=' })
    expect(await store.read('chat', name)).toEqual({ mediaType: 'image/jpeg', data: 'bGFyZ2U=' })
    await expect(store.read('chat', '../secret.png')).rejects.toThrow()
    await store.remove('chat')
    await expect(store.read('chat', name)).rejects.toThrow()
  })
})

describe('zooming a picture', () => {
  const sizes = { stage: { width: 400, height: 400 }, picture: { width: 400, height: 200 } }

  it('keeps the point under the pointer still and never lets the picture be dragged away', () => {
    const close = zoomAt({ scale: 1, x: 0, y: 0 }, 4, { x: 100, y: 0 }, sizes)
    expect(close).toEqual({ scale: 4, x: -300, y: 0 })
    expect(pan(close, -9999, 9999, sizes)).toEqual({ scale: 4, x: -600, y: 200 })
    expect(zoomAt(close, 0.01, { x: 0, y: 0 }, sizes)).toEqual({ scale: 1, x: 0, y: 0 })
  })
})
