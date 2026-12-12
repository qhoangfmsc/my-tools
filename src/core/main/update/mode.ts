import { app } from 'electron'
import { spawn } from 'node:child_process'
import { closeSync, existsSync, openSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import type { ModeStatus, RunMode } from '../../shared/types'
import { projectDir } from '../env'

/** Written into the app at build time (see electron.vite.config.ts). */
declare const __BUILD__: { nodeDir: string }

const INSTALLED_APP = '/Applications/Our Globe.app'

/** The installed app is "user"; the source running live from the project folder (`electron-vite dev`) is "dev". */
export function modeStatus(): ModeStatus {
  const dir = projectDir()
  const mode: RunMode = app.isPackaged ? 'user' : 'dev'
  const canSwitch = mode === 'user' ? !!dir && existsSync(join(dir, 'node_modules/.bin/electron-vite')) : existsSync(INSTALLED_APP)
  return { mode, canSwitch }
}

/**
 * Quits this copy and opens the other one. A detached script waits for this process to be gone first, because both copies use the
 * same data folder and single-instance lock.
 */
export function switchMode(to: RunMode): void {
  const status = modeStatus()
  const dir = projectDir()
  if (!dir || status.mode === to || !status.canSwitch) throw new Error('Không chuyển được chế độ này, hãy thử lại')
  const logFile = join(app.getPath('userData'), 'mode.log')
  const log = openSync(logFile, 'w')
  // The script reads the project's own configuration and does not inherit the running copy's.
  const { DATABASE_URL: _url, MODELS_DIR: _models, ELECTRON_RUN_AS_NODE: _node, ...env } = process.env
  const child = spawn('/bin/bash', [join(dir, 'scripts/switch-mode.sh'), to, String(process.pid)], {
    cwd: dir,
    env: { ...env, PATH: [env.PATH, __BUILD__.nodeDir].filter(Boolean).join(delimiter) },
    detached: true,
    stdio: ['ignore', log, log]
  })
  closeSync(log)
  child.unref()
  app.quit()
}
