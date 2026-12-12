import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { CLAUDE_LOGGED_OUT, CLAUDE_MISSING, isLoggedOut, claudeNeed } from '../../shared/claude-recovery'
import { parseUsage, type UsageWindow } from '../../shared/claude-usage'
import { claudeBinary, claudeWorkdir } from '../env'
import { claudeEnv, ClaudeProvider } from './claude'
import { withClaudeRecovery } from './recovery'

/** Makes a very short call with the small model just so the server reports current usage. Null when that does not work either. */
export async function sessionPercentNow(): Promise<number | null> {
  const ai = new ClaudeProvider(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), model: 'haiku', systemPrompt: 'Reply with exactly one word: ok', persist: false, timeoutMs: 30_000 }))
  try {
    return (await ai.send({ appSessionId: randomUUID(), claudeSessionId: null, prompt: 'ok', onDelta: () => {} })).sessionPercent
  } catch {
    return null
  } finally {
    ai.dispose()
  }
}

/** Asks the CLI for current usage. The /usage command runs locally and costs no tokens. */
function readUsage(): Promise<UsageWindow[]> {
  const binary = claudeBinary()
  if (!binary) return Promise.reject(new Error(CLAUDE_MISSING))
  const args = ['-p', '/usage', '--output-format', 'json', '--no-session-persistence', '--strict-mcp-config', '--setting-sources', '', '--safe-mode']
  return new Promise((resolve, reject) => {
    const child = execFile(binary, args, { cwd: claudeWorkdir(), env: claudeEnv(process.env), timeout: 30_000 }, (error, stdout, stderr) => {
      try {
        const windows = parseUsage(String((JSON.parse(stdout) as { result?: unknown }).result))
        if (!windows.length) throw new Error('empty')
        resolve(windows)
      } catch {
        if (isLoggedOut(`${stdout}\n${stderr}`)) reject(new Error(CLAUDE_LOGGED_OUT))
        else reject(new Error(error ? `Không đọc được mức dùng Claude: ${error.message}` : 'Claude không cho biết mức đã dùng. Bấm làm mới để thử lại.'))
      }
    })
    child.stdin?.end()
  })
}

/**
 * Current Claude plan usage. When /usage cannot be read, falls back to the percentage of the 5-hour session the server
 * reports on a tiny call, so the bar still shows something.
 */
export function claudeUsage(): Promise<UsageWindow[]> {
  return withClaudeRecovery(async () => {
    try {
      return await readUsage()
    } catch (error) {
      if (claudeNeed(error)) throw error
      const percent = await sessionPercentNow()
      if (percent === null) throw error
      return [{ label: 'Phiên 5 giờ', percent, resets: '' }]
    }
  })
}
