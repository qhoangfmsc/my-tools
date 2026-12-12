import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'
import { createClaudeLocator, findBinary, shellProbe } from './ai/locate'

export { findBinary }

const EXTRA_PATHS = ['/opt/homebrew/bin', '/usr/local/bin', join(homedir(), '.local/bin'), join(homedir(), '.claude/local')]

/** The .env file is optional, e.g. to set CLAUDE_PATH. */
export function loadEnv(): void {
  const files = [join(app.getPath('userData'), '.env'), ...(app.isPackaged ? [] : [join(app.getAppPath(), '.env')])]
  for (const file of files) {
    if (!existsSync(file)) continue
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
      if (match && !process.env[match[1]!]) process.env[match[1]!] = match[2]!.replace(/^["']|["']$/g, '')
    }
  }
  // An app launched from Finder has a very short PATH.
  process.env.PATH = [...new Set([...(process.env.PATH ?? '').split(delimiter), ...EXTRA_PATHS])].join(delimiter)
}

/** Written into the app at build time (see electron.vite.config.ts). */
declare const __BUILD__: { projectDir: string }

/**
 * The project folder holding Our Globe's source code (the installed app remembers where it was built from), or null when it is
 * gone. Used to let Claude edit the app itself; the installed app then picks the change up through its local update.
 */
export function projectDir(): string | null {
  const dir = app.isPackaged ? __BUILD__.projectDir : app.getAppPath()
  return existsSync(join(dir, 'package.json')) && existsSync(join(dir, 'src/tools')) ? dir : null
}

/** Finds the Claude CLI; when it is not found, rescans the usual folders and asks the login shell before giving up. */
export const claudeBinary = createClaudeLocator({ env: process.env, extra: EXTRA_PATHS, probe: shellProbe, now: Date.now })

/** Remembers where the user pointed to the Claude CLI: used now and written to the data folder's .env for the next launches. */
export function rememberClaudePath(file: string): void {
  process.env.CLAUDE_PATH = file
  const env = join(app.getPath('userData'), '.env')
  const lines = existsSync(env) ? readFileSync(env, 'utf8').split('\n').filter((line) => !/^\s*CLAUDE_PATH\s*=/.test(line) && line !== '') : []
  writeFileSync(env, [...lines, `CLAUDE_PATH=${file}`].join('\n') + '\n')
}

export function claudeWorkdir(): string {
  const dir = join(app.getPath('userData'), 'claude-workdir')
  mkdirSync(dir, { recursive: true })
  return dir
}

/** On-device AI models. The packaged build uses the models in the data folder (scripts/install.sh copies them there). */
export const modelsDir = () =>
  process.env.MODELS_DIR || (app.isPackaged ? join(app.getPath('userData'), 'models') : join(app.getAppPath(), 'resources/whisper/models'))

export const whisperModel = () => join(modelsDir(), 'ggml-small.bin')
