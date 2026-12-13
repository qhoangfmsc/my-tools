/** A reply stopped by the plan limit, run again by itself: the real chat service and database, with a fake Claude CLI. */
import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { AgentConfig } from '../src/tools/assistant/main/agent'
import { ChatService } from '../src/tools/assistant/main/chat'
import { PictureStore } from '../src/tools/assistant/main/pictures'
import { chats, messages } from '../src/tools/assistant/main/repository'
import { Retries, retryStore } from '../src/tools/assistant/main/retry'
import { DEFAULT_SETTINGS } from '../src/tools/assistant/shared/types'

const dir = mkdtempSync(join(tmpdir(), 'resume '))
vi.mock('electron', () => ({ app: { getPath: () => dir }, safeStorage: {}, shell: {} }))

const flag = join(dir, 'limit-over')
/** Answers with the limit error until the flag file exists, then echoes back what it was sent. */
const FAKE_CLI = `#!/usr/bin/env node
const out = (line) => process.stdout.write(JSON.stringify(line) + '\\n')
require('readline').createInterface({ input: process.stdin }).on('line', (raw) => {
  const m = JSON.parse(raw)
  if (m.type !== 'user') return
  if (!require('fs').existsSync(${JSON.stringify(flag)})) {
    return out({ type: 'result', subtype: 'success', is_error: true, session_id: 's1', result: "You've hit your session limit · resets 3pm" })
  }
  const got = typeof m.message.content === 'string' ? m.message.content : m.message.content.map((c) => c.type === 'image' ? '[picture ' + c.source.data + ']' : c.text).join(' ')
  out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Got: ' + got } } })
  out({ type: 'result', subtype: 'success', session_id: 's1', result: 'ok' })
})
`

describe('assistant: running a failed reply again', () => {
  beforeAll(() => {
    execFileSync('bash', [resolve(__dirname, '../scripts/migrate.sh')], { env: { ...process.env, APP_USER_DATA: dir }, stdio: 'pipe' })
  }, 60_000)
  afterAll(async () => {
    await (await import('../src/core/main/database/client')).disconnect()
    rmSync(dir, { recursive: true, force: true })
  })

  it('waits for the limit to pass, then answers the same message in the same place, picture included', async () => {
    const binary = join(dir, 'claude')
    writeFileSync(binary, FAKE_CLI)
    chmodSync(binary, 0o755)
    const config: AgentConfig = { binary, cwd: dir, model: 'sonnet', tools: [], dirs: [], mcpFile: null, systemPrompt: 'p', code: false }
    const notices: string[] = []
    let now = new Date()
    const service: ChatService = new ChatService(() => config, () => DEFAULT_SETTINGS, () => {}, (title) => notices.push(title), new PictureStore(join(dir, 'pictures')), {
      drop: (chatId) => void retries.cancel(chatId),
      settled: (chatId, reply) => retries.settle(chatId, reply.status, reply.error ?? '')
    })
    const retries: Retries = new Retries(retryStore(), {
      resume: (chatId) => service.resume(chatId), isRunning: (chatId) => service.isRunning(chatId),
      usedUp: () => Promise.resolve(existsSync(flag) ? null : 'Hết lượt'), online: () => true, changed: () => {}, now: () => now
    })

    const chat = await chats.create('sonnet', '')
    await service.send(chat.id, { text: 'hello', files: [], pictures: [{ mediaType: 'image/jpeg', data: 'c21hbGw=', thumb: 'data:image/jpeg;base64,dGh1bWI=', view: 'bGFyZ2U=' }] })
    await vi.waitFor(() => expect(notices).toHaveLength(1), { timeout: 10_000 })
    const failed = (await messages.list(chat.id))[1]!
    expect(failed).toMatchObject({ status: 'error', error: expect.stringContaining('session limit') })

    await retries.arm(chat.id, failed.error!)
    await vi.waitFor(() => expect(retries.list()[0]!.note).toBe('Hết lượt'))
    // Saved, so it goes on after a restart.
    expect((await retryStore().load()).items.map((r) => r.chatId)).toEqual([chat.id])

    writeFileSync(flag, '')
    now = new Date(now.getTime() + 6 * 60_000)
    await retries.tick()
    await vi.waitFor(() => expect(notices).toHaveLength(2), { timeout: 10_000 })
    const list = await messages.list(chat.id)
    expect(list).toHaveLength(2)
    expect(list[1]).toMatchObject({ id: failed.id, status: 'done', error: null, blocks: [{ type: 'text', text: 'Got: [picture bGFyZ2U=] hello' }] })
    expect(retries.list()).toEqual([])
    retries.dispose()
    service.dispose()
  }, 30_000)
})
