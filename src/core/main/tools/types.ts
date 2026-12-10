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
  /** Same as `BackgroundContext.notify`: in-app card, plus a device notification when Our Globe is not in front. */
  notify: BackgroundContext['notify']
  /** Throws if the app is updating (no new work should start). */
  assertNotUpdating(): void
  /** Internal room server: chat and sharing for other devices on the same network. */
  lan: Lan
}

export interface ToolInstance {
  dispose(): void
}

/** Extra choices for a notification. */
interface NotifyOptions {
  /** Ring the Our Globe notice sound. */
  chime?: boolean
  /** In-app cards with this tag are skipped while the tool's screen is showing that very thing (see `useNotices().watch`). */
  tag?: string
  /** Handed to the tool when the notification is clicked (e.g. which chat room to open). */
  detail?: string
}

export interface BackgroundContext {
  /**
   * A notice card inside the app, always; plus a device notification (over other apps) when Our Globe is not in front and
   * device notifications are on in the general settings. Clicking either opens the app on this very tool.
   */
  notify(message: { title: string; body: string }, options?: NotifyOptions): void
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
