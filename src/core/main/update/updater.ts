import { app } from 'electron'
import { spawn } from 'node:child_process'
import { closeSync, existsSync, openSync, readFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import type { UpdateStatus } from '../../shared/types'
import { overview, stamp } from './changes'
import { fingerprint } from './fingerprint'
import { review } from './risk'

/** Written into the app at packaging time (see electron.vite.config.ts). */
declare const __BUILD__: { projectDir: string; nodeDir: string; fingerprint: string; builtAt: string; risks: string[]; files: Record<string, string>; notes: string[] }

const CHECK_EVERY_MS = 30_000
/** This long means the script is considered stuck. */
const INSTALL_TIMEOUT_MS = 10 * 60_000

/**
 * Local update: the running build compares the source in the project folder with what it was packaged from.
 * Clicking update runs scripts/install.sh, which builds, closes the old app and opens the new one.
 */
export class Updater {
  private state: UpdateStatus['state'] = 'current'
  private error: string | null = null
  private review: { id: string; items: string[] } = { id: '', items: [] }
  private changes: UpdateStatus['changes'] = { notes: [], areas: [], data: false }
  /** The project state the two were made of, so it is scanned once per change. */
  private scanned = ''
  private timer: NodeJS.Timeout | undefined

  constructor(private readonly emit: (status: UpdateStatus) => void) {}

  get updating() {
    return this.state === 'updating'
  }

  private get script() {
    return join(__BUILD__.projectDir, 'scripts/install.sh')
  }

  status(): UpdateStatus {
    return { state: this.state, version: app.getVersion(), builtAt: __BUILD__.builtAt, error: this.error, review: this.review.items, reviewId: this.review.id, changes: this.changes }
  }

  start(): void {
    this.check()
    this.timer = setInterval(() => this.check(), CHECK_EVERY_MS)
  }

  dispose(): void {
    clearInterval(this.timer)
  }

  check(): UpdateStatus {
    if (this.state === 'updating' || this.state === 'failed') return this.status()
    let next: UpdateStatus['state'] = 'unsupported'
    const before = this.scanned
    try {
      if (app.isPackaged && existsSync(this.script)) {
        next = fingerprint(__BUILD__.projectDir) === __BUILD__.fingerprint ? 'current' : 'available'
        this.scan()
      }
    } catch {
      // The project folder is mid-edit or unreadable: check again next time.
      next = this.state
    }
    if (next !== this.state || this.scanned !== before) {
      this.state = next
      this.emit(this.status())
    }
    return this.status()
  }

  private scan(): void {
    const now = stamp(__BUILD__.projectDir)
    if (now === this.scanned) return
    this.review = review(__BUILD__.projectDir, __BUILD__.risks)
    this.changes = overview(__BUILD__.projectDir, __BUILD__)
    this.scanned = now
  }

  /** `rebuild`: repackage even if the source did not change, e.g. the machine just gained a tool for attaching the widget. */
  install(rebuild = false, seen = ''): void {
    if (this.state !== 'available' && this.state !== 'failed' && !(rebuild && this.state === 'current')) return
    // Checked again at the last moment: nothing runs that the user has not been shown.
    try {
      this.scanned = ''
      this.scan()
    } catch (error) {
      throw new Error('Chưa đọc được code để kiểm tra (có file đang sửa dở), hãy đợi một chút rồi bấm lại', { cause: error })
    }
    if (this.review.id && this.review.id !== seen) {
      this.emit(this.status())
      throw new Error('Code có thay đổi cần xem trước khi cập nhật: hãy đọc danh sách trên thanh cập nhật rồi bấm lại')
    }
    const logFile = join(app.getPath('userData'), 'update.log')
    const log = openSync(logFile, 'w')
    // The script reads the project's own configuration and does not inherit the running build's.
    const { DATABASE_URL: _url, MODELS_DIR: _models, ...env } = process.env
    const child = spawn('/bin/bash', [this.script], {
      cwd: __BUILD__.projectDir,
      env: { ...env, PATH: [env.PATH, __BUILD__.nodeDir].filter(Boolean).join(delimiter) },
      detached: true,
      stdio: ['ignore', log, log]
    })
    closeSync(log)
    // On success this app is closed before the script finishes.
    const watchdog = setTimeout(() => {
      try {
        process.kill(-child.pid!, 'SIGTERM')
      } catch {
        // the script has finished
      }
      fail('Cập nhật quá lâu nên đã dừng')
    }, INSTALL_TIMEOUT_MS)
    const fail = (reason: string) => {
      clearTimeout(watchdog)
      this.state = 'failed'
      this.error = `${reason}\nChi tiết: ${logFile}`
      this.emit(this.status())
    }
    child.on('error', (e) => fail(e.message))
    child.on('exit', (code) => {
      if (this.state !== 'updating') return
      if (code === 0) {
        // Install finished yet this old build is still alive: reopen on its own instead of looping forever.
        clearTimeout(watchdog)
        app.relaunch()
        app.quit()
        return
      }
      const tail = readFileSync(logFile, 'utf8').trim().split('\n').slice(-2).join('\n')
      fail(tail || `Script dừng với mã ${code}`)
    })
    child.unref()
    this.state = 'updating'
    this.error = null
    this.emit(this.status())
  }
}
