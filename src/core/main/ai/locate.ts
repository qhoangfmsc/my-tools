import { execFileSync } from 'node:child_process'
import { accessSync, constants } from 'node:fs'
import { delimiter, isAbsolute, join } from 'node:path'

/** What a login shell says: its PATH and where it finds `claude`. */
export interface ShellProbe {
  path: string
  claude: string
}

const executable = (file: string) => {
  try {
    accessSync(file, constants.X_OK)
    return true
  } catch {
    return false
  }
}

export function findBinary(name: string, override = '', path = process.env.PATH ?? ''): string | null {
  const candidates = [...(override ? [override] : []), ...path.split(delimiter).filter(Boolean).map((dir) => join(dir, name))]
  return candidates.find(executable) ?? null
}

const addPaths = (path: string | undefined, more: string[]) => [...new Set([...(path ?? '').split(delimiter), ...more].filter(Boolean))].join(delimiter)

export function parseProbe(output: string): ShellProbe | null {
  const match = /<<PATH>>(.*?)<<CLAUDE>>(.*?)<<END>>/s.exec(output)
  return match ? { path: match[1]!, claude: match[2]!.trim() } : null
}

/** Asks the user's login shell (it reads their profile files, which an app launched from Finder never saw). */
export function shellProbe(): ShellProbe | null {
  const shell = process.env.SHELL || '/bin/zsh'
  try {
    const output = execFileSync(shell, ['-ilc', 'printf "<<PATH>>%s<<CLAUDE>>%s<<END>>" "$PATH" "$(command -v claude)"'], {
      encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore']
    })
    return parseProbe(output)
  } catch {
    return null
  }
}

/** A shell lookup is slow, so after a miss it is not repeated for this long. */
const PROBE_COOLDOWN_MS = 20_000

/**
 * Finds the Claude CLI and fixes the search by itself: first the current PATH, then the usual install folders, then
 * whatever the login shell knows. Only a miss after all of that needs the user.
 */
export function createClaudeLocator(deps: { env: NodeJS.ProcessEnv; extra: string[]; probe: () => ShellProbe | null; now: () => number }): () => string | null {
  let probedAt = -Infinity
  const { env } = deps
  const direct = () => findBinary('claude', env.CLAUDE_PATH, env.PATH)
  return () => {
    const found = direct()
    if (found) return found
    env.PATH = addPaths(env.PATH, deps.extra)
    const rescanned = direct()
    if (rescanned) return rescanned
    if (deps.now() - probedAt < PROBE_COOLDOWN_MS) return null
    probedAt = deps.now()
    const probed = deps.probe()
    if (!probed) return null
    env.PATH = addPaths(env.PATH, probed.path.split(delimiter))
    return direct() ?? (isAbsolute(probed.claude) && executable(probed.claude) ? probed.claude : null)
  }
}
