import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClaudeLocator, parseProbe } from '../src/core/main/ai/locate'
import { recovery, withClaudeRecovery } from '../src/core/main/ai/recovery'
import { CLAUDE_LOGGED_OUT, CLAUDE_MISSING, claudeNeed } from '../src/core/shared/claude-recovery'

function installClaude(): string {
  const dir = mkdtempSync(join(tmpdir(), 'globe-claude-'))
  mkdirSync(join(dir, 'bin'))
  const file = join(dir, 'bin', 'claude')
  writeFileSync(file, '#!/bin/sh\n')
  chmodSync(file, 0o755)
  return join(dir, 'bin')
}

describe('claude CLI: what the user can fix', () => {
  it('recognizes a missing CLI and a signed-out account, and nothing else', () => {
    expect(claudeNeed(new Error(CLAUDE_MISSING))).toBe('locate')
    expect(claudeNeed(new Error(CLAUDE_LOGGED_OUT))).toBe('login')
    expect(claudeNeed(new Error('Claude: Not logged in · Please run /login'))).toBe('login')
    expect(claudeNeed(new Error('Invalid API key'))).toBe('login')
    expect(claudeNeed(new Error('Claude phản hồi quá lâu, hãy thử lại'))).toBeNull()
  })
})

describe('claude CLI: finding it by itself', () => {
  const locator = (env: NodeJS.ProcessEnv, probe: () => { path: string; claude: string } | null, extra: string[] = []) =>
    createClaudeLocator({ env, extra, probe, now: () => 0 })

  it('finds it on the current PATH without asking the shell', () => {
    const bin = installClaude()
    expect(locator({ PATH: bin }, () => { throw new Error('should not ask') })()).toBe(join(bin, 'claude'))
  })

  it('rescans the usual install folders', () => {
    const bin = installClaude()
    expect(locator({ PATH: '/nowhere' }, () => null, [bin])()).toBe(join(bin, 'claude'))
  })

  it('asks the login shell and keeps its PATH', () => {
    const bin = installClaude()
    const env: NodeJS.ProcessEnv = { PATH: '/nowhere' }
    expect(locator(env, () => ({ path: ['/other', bin].join(delimiter), claude: join(bin, 'claude') }))()).toBe(join(bin, 'claude'))
    expect(env.PATH).toContain(bin)
  })

  it('ignores a shell alias and a stale CLAUDE_PATH, and does not repeat the slow shell lookup', () => {
    let asked = 0
    const find = locator({ PATH: '/nowhere', CLAUDE_PATH: '/gone/claude' }, () => (asked++, { path: '/also-nowhere', claude: 'alias claude=foo' }))
    expect(find()).toBeNull()
    expect(find()).toBeNull()
    expect(asked).toBe(1)
  })

  it('reads the shell answer, noise around it included', () => {
    expect(parseProbe('welcome!\n<<PATH>>/a:/b<<CLAUDE>>/a/claude\n<<END>>bye')).toEqual({ path: '/a:/b', claude: '/a/claude' })
    expect(parseProbe('no markers')).toBeNull()
  })
})

describe('claude CLI: a failed job waits for the fix, then runs again', () => {
  it('fails right away when no window is there to show the button', async () => {
    await expect(withClaudeRecovery(() => Promise.reject(new Error(CLAUDE_MISSING)))).rejects.toThrow(CLAUDE_MISSING)
  })

  describe('with the app showing the button', () => {
    const shown: (string | null)[] = []
    beforeAll(() => recovery.attach((need) => shown.push(need)))
    afterAll(() => recovery.attach(null))

    it('retries by itself once the user signed in', async () => {
      let tries = 0
      const job = withClaudeRecovery(async () => {
        if (++tries === 1) throw new Error('Claude: Not logged in · Please run /login')
        return 'done'
      })
      await new Promise((resolve) => setTimeout(resolve, 10))
      expect(shown.at(-1)).toBe('login')
      recovery.fixed('login')
      await expect(job).resolves.toBe('done')
      expect(tries).toBe(2)
      expect(shown.at(-1)).toBeNull()
    })

    it('fails with the original error when the user closes the card', async () => {
      const job = withClaudeRecovery(() => Promise.reject(new Error(CLAUDE_MISSING)))
      await new Promise((resolve) => setTimeout(resolve, 10))
      recovery.dismiss()
      await expect(job).rejects.toThrow(CLAUDE_MISSING)
    })

    it('stops waiting when the job is cancelled', async () => {
      const cancel = new AbortController()
      const job = withClaudeRecovery(() => Promise.reject(new Error(CLAUDE_MISSING)), cancel.signal)
      await new Promise((resolve) => setTimeout(resolve, 10))
      cancel.abort(new Error('cancelled'))
      await expect(job).rejects.toThrow('cancelled')
      expect(shown.at(-1)).toBeNull()
    })

    it('does not wait for errors the user cannot fix with a button', async () => {
      await expect(withClaudeRecovery(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom')
    })
  })
})
