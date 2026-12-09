import { execFile } from 'node:child_process'
import { parseUsage, type UsageWindow } from '../../shared/claude-usage'
import { claudeEnv } from './claude'

/** Asks the CLI for current usage. The /usage command runs locally and costs no tokens. */
export function claudeUsage(binary: string | null, cwd: string): Promise<UsageWindow[]> {
  if (!binary) return Promise.reject(new Error('Không tìm thấy Claude Code CLI. Cài đặt rồi chạy: claude auth login'))
  const args = ['-p', '/usage', '--output-format', 'json', '--no-session-persistence', '--strict-mcp-config', '--setting-sources', '', '--safe-mode']
  return new Promise((resolve, reject) => {
    const child = execFile(binary, args, { cwd, env: claudeEnv(process.env), timeout: 30_000 }, (error, stdout) => {
      try {
        const windows = parseUsage(String((JSON.parse(stdout) as { result?: unknown }).result))
        if (!windows.length) throw new Error('trống')
        resolve(windows)
      } catch {
        reject(new Error(error ? `Không đọc được mức dùng Claude: ${error.message}` : 'Claude không cho biết mức đã dùng'))
      }
    })
    child.stdin?.end()
  })
}
