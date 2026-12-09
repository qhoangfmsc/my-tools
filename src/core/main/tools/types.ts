import type { BrowserWindow } from 'electron'
import type { ToolInfo } from '../../shared/tool'
import type { Activity } from '../../shared/types'
import type { Lan } from '../lan'
import type { Ipc } from '../ipc'
import type { ShortcutBinding } from '../shortcuts'

/** What the app shell hands a tool. A tool never touches windows, the tray or other tools directly. */
export interface ToolContext {
  ipc: Ipc
  window: () => BrowserWindow
  /** Sends an event to the tool's UI. */
  emit(event: unknown): void
  setActivity(state: Activity): void
  setShortcuts(bindings: ShortcutBinding[]): void
  /** Throws if the app is updating (no new work should start). */
  assertNotUpdating(): void
  /** Internal room server: chat and sharing for other devices on the same network. */
  lan: Lan
}

export interface ToolInstance {
  dispose(): void
}

export interface BackgroundContext {
  /** Operating system notification; clicking it opens the app on this very tool. */
  notify(message: { title: string; body: string }): void
  /** Internal room server: register shares from app launch so old links keep working. */
  lan: Lan
}

export interface MainTool {
  info: ToolInfo
  /** Only called when the user opens the tool for the first time, so unused tools cost no resources. */
  activate(context: ToolContext): Promise<ToolInstance>
  /** Very light work that must run from app launch, e.g. reminders. */
  background?(context: BackgroundContext): ToolInstance
}
