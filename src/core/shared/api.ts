import type { PermissionPane } from './permissions'
import type { Activity, CoreEvent, CoreSettings, Diagnostic, ShortcutStatus, UpdateStatus } from './types'

export interface CoreApi {
  tools: {
    /** Khởi động phần chạy nền của tool (chỉ lần đầu). */
    open(id: string): Promise<void>
    activity(): Promise<Record<string, Activity>>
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
  window: { hide(): Promise<void> }
  permissions: { openSettings(pane: PermissionPane): Promise<void> }
  onEvent(listener: (event: CoreEvent) => void): () => void
}
