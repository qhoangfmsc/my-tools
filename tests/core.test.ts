import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { ToolHost } from '../src/core/main/tools/host'
import type { MainTool, ToolContext } from '../src/core/main/tools/types'

// A path with spaces, like "Application Support" on a real machine.
const dir = mkdtempSync(join(tmpdir(), 'my tools '))
vi.mock('electron', () => ({ app: { getPath: () => dir }, dialog: {} }))

const deps = (seen: string[] = []) => ({
  context: () => ({}) as Omit<ToolContext, 'setActivity'>,
  onActivity: (id: string, state: string) => void seen.push(`${id}:${state}`)
})
const info = (id: string) => ({ id, name: id, description: '' })

describe('ToolHost', () => {
  it('only starts a tool when opened, and exactly once', async () => {
    const activate = vi.fn(async () => ({ dispose: () => {} }))
    const host = new ToolHost([{ info: info('a'), activate }], deps())
    expect(activate).not.toHaveBeenCalled()
    await Promise.all([host.open('a'), host.open('a')])
    expect(activate).toHaveBeenCalledTimes(1)
    await expect(host.open('x')).rejects.toThrow('Không có mini app')
  })
  it('if opening fails the next time retries', async () => {
    let calls = 0
    const host = new ToolHost([{ info: info('a'), activate: async () => {
      if (++calls === 1) throw new Error('hỏng')
      return { dispose: () => {} }
    } }], deps())
    await expect(host.open('a')).rejects.toThrow('hỏng')
    await host.open('a')
    expect(calls).toBe(2)
  })
  it('merges the busy state of many tools', async () => {
    const contexts: ToolContext[] = []
    const tool = (id: string): MainTool => ({ info: info(id), activate: async (c) => (contexts.push(c), { dispose: () => {} }) })
    const host = new ToolHost([tool('a'), tool('b')], deps())
    await host.open('a')
    await host.open('b')
    contexts[0]!.setActivity('recording')
    contexts[1]!.setActivity('idle')
    expect(host.busiest).toBe('recording')
    contexts[0]!.setActivity('idle')
    expect(host.busiest).toBe('idle')
  })
})

describe('SQLite', () => {
  beforeAll(() => {
    execFileSync('bash', [resolve(__dirname, '../scripts/migrate.sh')], { env: { ...process.env, APP_USER_DATA: dir }, stdio: 'pipe' })
  }, 60_000)
  afterAll(async () => {
    await (await import('../src/core/main/database/client')).disconnect()
    rmSync(dir, { recursive: true, force: true })
  })

  it('saves settings, rejects unknown keys', async () => {
    const { createCoreSettings } = await import('../src/core/main/settings')
    const settings = createCoreSettings()
    await settings.load()
    expect(settings.current.windowMode).toBe('window')
    await settings.update({ windowMode: 'overlay' })
    expect((await createCoreSettings().load()).windowMode).toBe('overlay')
    await expect(settings.update({ other: 1 })).rejects.toThrow()
  })

  it('one chat round: heard speech attaches to the message, deleting the session deletes everything', async () => {
    const { sessions, segments, messages } = await import('../src/tools/voice-assistant/main/repositories')
    const { db } = await import('../src/core/main/database/client')
    const { id } = await sessions.create('thử')
    const heard = await segments.add({ sessionId: id, source: 'System', language: 'en', content: 'hi', startMs: 0, endMs: 1 })
    const { user } = await messages.createTurn(id, 'hi', 'prompt', [heard.id], 'haiku')
    expect(await segments.unsent(id)).toEqual([])
    const detail = await sessions.open(id)
    expect(detail.messages.map((m) => m.role)).toEqual(['User', 'Assistant'])
    expect(detail.segments[0]!.messageId).toBe(user.id)
    await messages.failStale()
    expect((await sessions.open(id)).messages[1]!.status).toBe('error')
    await sessions.delete(id)
    expect([await db().voiceMessage.count(), await db().voiceSegment.count()]).toEqual([0, 0])
  })
})
