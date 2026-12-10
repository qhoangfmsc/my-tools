import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { shell } from 'electron'
import { claudeEnv } from '../../../core/main/ai/claude'
import { remoteLink } from '../shared/rules'

/** Where Claude Desktop installs itself on macOS and Windows. */
function desktopCandidates(): string[] {
  if (process.platform === 'darwin') return ['/Applications/Claude.app', join(homedir(), 'Applications/Claude.app')]
  const local = process.env.LOCALAPPDATA ?? join(homedir(), 'AppData/Local')
  return [join(local, 'AnthropicClaude/claude.exe'), join(local, 'Programs/Claude/Claude.exe')]
}

/** The installed Claude Desktop app, or null. */
export const desktopApp = (): string | null => desktopCandidates().find((path) => existsSync(path)) ?? null

export async function openDesktop(): Promise<void> {
  const app = desktopApp()
  if (!app) throw new Error('Chưa cài Claude Desktop')
  const error = await shell.openPath(app)
  if (error) throw new Error(error)
}

/** Runs a short Claude CLI command (no input) and returns what it printed. */
function run(binary: string, args: string[], cwd: string, timeoutMs = 60_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { cwd, env: claudeEnv(process.env), stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (out += d))
    const timer = setTimeout(() => (child.kill(), reject(new Error('Claude CLI phản hồi quá lâu'))), timeoutMs)
    child.on('error', (error) => (clearTimeout(timer), reject(error)))
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code === 0) resolve(out)
      else reject(new Error(cliError(out) || `Claude CLI dừng với mã ${code}`))
    })
  })
}

/** The CLI's own messages are English; the ones a user can act on get a Vietnamese explanation. */
function cliError(output: string): string {
  // Drops the terminal colour codes the CLI prints.
  const text = output.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').trim()
  if (/not trusted/i.test(text)) return `Claude Code chưa tin cậy thư mục này. Mở Terminal, chạy "claude" trong thư mục đó một lần và chọn tin cậy, rồi thử lại.\n${text}`
  return text.split('\n').slice(-3).join('\n')
}

/** Hands a saved conversation to Claude Desktop, which opens it and carries on. */
export async function moveToDesktop(binary: string, cwd: string, sessionId: string): Promise<void> {
  if (!desktopApp()) throw new Error('Chưa cài Claude Desktop')
  await run(binary, ['--desktop', '--resume', sessionId], cwd)
}

/**
 * Continues a saved conversation as a background Claude Code session with Remote Control on, so it can be used from
 * claude.ai/code or the Claude phone app. Returns the background id and, once the session reports it, its web link.
 */
export async function startRemote(binary: string, cwd: string, sessionId: string, name: string, model: string): Promise<{ id: string; url: string | null }> {
  const out = await run(binary, ['--bg', '--remote-control', name, '--resume', sessionId, '--model', model], cwd)
  const id = /backgrounded\s*·\s*([0-9a-f]{6,})/i.exec(out)?.[1]
  if (!id) throw new Error(cliError(out) || 'Không bật được điều khiển từ xa')
  // The link shows up in the session's screen a few seconds after it starts.
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 1000))
    const url = remoteLink(await run(binary, ['logs', id], cwd).catch(() => ''))
    if (url) return { id, url }
  }
  return { id, url: null }
}

/** Ends the background session; the conversation is kept, so the chat continues in the app from where it was. */
export async function stopRemote(binary: string, cwd: string, id: string): Promise<void> {
  await run(binary, ['stop', id], cwd).catch(() => '')
  await run(binary, ['rm', id], cwd).catch(() => '')
}
