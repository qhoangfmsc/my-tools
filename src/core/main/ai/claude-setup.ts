import { execFile, spawn } from 'node:child_process'
import { dialog, type BrowserWindow } from 'electron'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { claudeBinary, rememberClaudePath } from '../env'
import { claudeEnv } from './claude'
import { recovery } from './recovery'

const run = promisify(execFile)

/** Signing in waits for the user in the browser; give up after this long. */
const LOGIN_MS = 5 * 60_000

/** True when the CLI says it is signed in. */
async function isSignedIn(binary: string): Promise<boolean> {
  try {
    const { stdout } = await run(binary, ['auth', 'status'], { timeout: 15_000, env: claudeEnv(process.env) })
    return (JSON.parse(stdout) as { loggedIn?: boolean }).loggedIn === true
  } catch {
    return false
  }
}

/** The two buttons of the "Claude needs help" card; after each one works, the jobs waiting for it run again. */
export function createClaudeSetup(window: () => BrowserWindow) {
  let signingIn = false
  return {
    /** Lets the user point at the `claude` file when no search finds it. False if they closed the dialog. */
    async locate(): Promise<boolean> {
      const picked = await dialog.showOpenDialog(window(), {
        title: 'Chọn file claude',
        defaultPath: join(homedir(), '.local/bin'),
        properties: ['openFile', 'showHiddenFiles']
      })
      const file = picked.filePaths[0]
      if (picked.canceled || !file) return false
      try {
        await run(file, ['--version'], { timeout: 15_000, env: claudeEnv(process.env) })
      } catch {
        throw new Error('File này không chạy được như Claude Code CLI. Hãy chọn đúng file "claude".')
      }
      rememberClaudePath(file)
      recovery.fixed('locate')
      return true
    },
    /** Runs `claude auth login` (it opens the browser) and waits until it finishes. */
    async login(): Promise<void> {
      const binary = claudeBinary()
      if (!binary) throw new Error('Không tìm thấy Claude Code CLI. Hãy chọn vị trí của nó trước.')
      if (signingIn) throw new Error('Đang đăng nhập, hoàn tất trong trình duyệt vừa mở.')
      signingIn = true
      try {
        await new Promise<void>((resolve, reject) => {
          const child = spawn(binary, ['auth', 'login'], { env: claudeEnv(process.env), stdio: 'ignore' })
          const timer = setTimeout(() => (child.kill(), reject(new Error('Đăng nhập quá lâu. Bấm "Đăng nhập" để thử lại.'))), LOGIN_MS)
          child.on('error', (error) => (clearTimeout(timer), reject(error)))
          child.on('close', () => (clearTimeout(timer), resolve()))
        })
      } finally {
        signingIn = false
      }
      if (!(await isSignedIn(binary))) throw new Error('Đăng nhập chưa xong. Bấm "Đăng nhập" để thử lại.')
      recovery.fixed('login')
    },
    /** The user closed the card: the waiting jobs fail with their own error. */
    dismiss(): void {
      recovery.dismiss()
    }
  }
}
