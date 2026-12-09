import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { Diagnostic } from '../shared/types'
import { claudeEnv } from './ai/claude'
import { db, databaseFile } from './database/client'
import { claudeBinary } from './env'

const exec = promisify(execFile)

export async function check(name: string, fix: string, test: () => Promise<string>, status: Diagnostic['status'] = 'missing'): Promise<Diagnostic> {
  try {
    return { name, status: 'ready', detail: await test() }
  } catch (error) {
    return { name, status, detail: (error as Error).message.split('\n').filter(Boolean).slice(-2).join(' '), fix }
  }
}

export function must(value: string | null, what: string): string {
  if (!value) throw new Error(`Không tìm thấy ${what}`)
  return value
}

/** A tool that uses Claude merges these two entries into its own diagnostics. */
export function claudeChecks(): Promise<Diagnostic>[] {
  const claude = () => must(claudeBinary(), 'claude')
  return [
    check('Claude Code CLI', 'Cài Claude Code, hoặc đặt CLAUDE_PATH trong file .env.', async () =>
      (await exec(claude(), ['--version'], { timeout: 15000, env: claudeEnv(process.env) })).stdout.trim()),
    check('Đăng nhập Claude', 'Chạy trong Terminal: claude auth login', async () => {
      const { stdout } = await exec(claude(), ['auth', 'status'], { timeout: 15000, env: claudeEnv(process.env) })
      if (!(JSON.parse(stdout) as { loggedIn?: boolean }).loggedIn) throw new Error('Chưa đăng nhập')
      return 'Đã đăng nhập'
    }, 'setup')
  ]
}

export const coreDiagnostics = () => Promise.all([
  check('Cơ sở dữ liệu', 'Chạy: npm run db:migrate', async () => {
    await db().appSetting.count()
    return databaseFile()
  }, 'setup'),
  ...claudeChecks()
])
