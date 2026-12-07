import type { LockOptions, LockState } from './lock'
import type { PermissionPane } from './permissions'
import type { Activity, CoreEvent, CoreSettings, Diagnostic, ShortcutStatus, UpdateStatus } from './types'

export interface CoreApi {
  tools: {
    /** Khởi động phần chạy nền của tool (chỉ lần đầu). */
    open(id: string): Promise<void>
    activity(): Promise<Record<string, Activity>>
  }
  /** Khoá tool bằng mật khẩu. Các lệnh đổi trạng thái trả về trạng thái mới. */
  lock: {
    state(): Promise<LockState>
    set(id: string, password: string, options: LockOptions): Promise<LockState>
    remove(id: string, password: string): Promise<LockState>
    unlock(id: string, password: string): Promise<LockState>
    touch(id: string): Promise<void>
    leave(id: string): Promise<LockState>
    /** id null: khoá tất cả. */
    lockNow(id: string | null): Promise<LockState>
    change(current: string, next: string): Promise<LockState>
    reset(next: string): Promise<LockState>
  }
  settings: {
    get(): Promise<CoreSettings>
    update(patch: Partial<CoreSettings>): Promise<CoreSettings>
    shortcuts(): Promise<ShortcutStatus[]>
  }
  diagnostics: { run(): Promise<Diagnostic[]> }
  update: {
    check(): Promise<UpdateStatus>
    install(): Promise<void>
  }
  window: {
    hide(): Promise<void>
    /** Phóng cửa sổ thường lên cỡ này (không thu nhỏ); null là trả về cỡ cũ. */
    fit(size: { width: number; height: number } | null): Promise<void>
  }
  permissions: { openSettings(pane: PermissionPane): Promise<void> }
  onEvent(listener: (event: CoreEvent) => void): () => void
}
