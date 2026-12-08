import { app } from 'electron'
import { spawn } from 'node:child_process'
import { closeSync, existsSync, openSync, readFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import type { UpdateStatus } from '../../shared/types'
import { fingerprint } from './fingerprint'

/** Ghi vào bản app lúc đóng gói (xem electron.vite.config.ts). */
declare const __BUILD__: { projectDir: string; nodeDir: string; fingerprint: string; builtAt: string }

const CHECK_EVERY_MS = 30_000
/** Quá lâu thế này thì coi như script bị kẹt. */
const INSTALL_TIMEOUT_MS = 10 * 60_000

/**
 * Cập nhật tại máy: bản đang chạy so mã nguồn trong thư mục dự án với lúc nó được đóng gói.
 * Bấm cập nhật thì chạy scripts/install.sh, script này build, đóng app cũ và mở bản mới.
 */
export class Updater {
  private state: UpdateStatus['state'] = 'current'
  private error: string | null = null
  private timer: NodeJS.Timeout | undefined

  constructor(private readonly emit: (status: UpdateStatus) => void) {}

  get updating() {
    return this.state === 'updating'
  }

  private get script() {
    return join(__BUILD__.projectDir, 'scripts/install.sh')
  }

  status(): UpdateStatus {
    return { state: this.state, version: app.getVersion(), builtAt: __BUILD__.builtAt, error: this.error }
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
    try {
      if (app.isPackaged && existsSync(this.script)) {
        next = fingerprint(__BUILD__.projectDir) === __BUILD__.fingerprint ? 'current' : 'available'
      }
    } catch {
      // Thư mục dự án đang được sửa dở hoặc không đọc được: lần sau kiểm tra lại.
      next = this.state
    }
    if (next !== this.state) {
      this.state = next
      this.emit(this.status())
    }
    return this.status()
  }

  /** `rebuild`: đóng gói lại dù mã nguồn không đổi, ví dụ máy vừa có thêm công cụ để gắn widget. */
  install(rebuild = false): void {
    if (this.state !== 'available' && this.state !== 'failed' && !(rebuild && this.state === 'current')) return
    const logFile = join(app.getPath('userData'), 'update.log')
    const log = openSync(logFile, 'w')
    // Script tự đọc cấu hình của dự án, không thừa hưởng cấu hình của bản đang chạy.
    const { DATABASE_URL: _url, MODELS_DIR: _models, ...env } = process.env
    const child = spawn('/bin/bash', [this.script], {
      cwd: __BUILD__.projectDir,
      env: { ...env, PATH: [env.PATH, __BUILD__.nodeDir].filter(Boolean).join(delimiter) },
      detached: true,
      stdio: ['ignore', log, log]
    })
    closeSync(log)
    // Thành công thì app này bị đóng trước khi script kết thúc.
    const watchdog = setTimeout(() => {
      try {
        process.kill(-child.pid!, 'SIGTERM')
      } catch {
        // script đã kết thúc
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
        // Đã cài xong mà bản cũ này vẫn sống: tự mở lại thay vì quay vòng mãi.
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
