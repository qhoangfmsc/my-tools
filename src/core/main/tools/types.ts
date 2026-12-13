import type { BrowserWindow } from 'electron'
import type { Brief, BriefContent } from '../../shared/brief'
import type { KeptSound, SoundShelf } from '../../shared/sounds'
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
  /** Same as `BackgroundContext.notify`: in-app card, plus a device notification when Our World is not in front. */
  notify: BackgroundContext['notify']
  /** Throws if the app is updating (no new work should start). */
  assertNotUpdating(): void
  /** Internal room server: chat and sharing for other devices on the same network. */
  lan: Lan
  /** The audio other mini apps keep (see `MainTool.sounds`). */
  library: SoundLibrary
  /** What the mini apps have that is new today (see `MainTool.brief`). */
  brief(): Promise<Brief>
}

/** The audio a mini app keeps, offered to the music library. Must work without the tool having been opened. */
export interface SoundProvider {
  list(): Promise<KeptSound[]>
  read(id: string): Promise<Uint8Array>
}

/** What a mini app reports in the daily notice. Must work without the tool having been opened. */
export interface BriefProvider {
  today(now: Date): Promise<BriefContent>
}

export interface SoundLibrary {
  shelf(): Promise<SoundShelf>
  /** `key` as in `SharedSound.key`. */
  read(key: string): Promise<Uint8Array>
}

export interface ToolInstance {
  dispose(): void
}

/** Extra choices for a notification. */
interface NotifyOptions {
  /** Ring the Our World notice sound. */
  chime?: boolean
  /** In-app cards with this tag are skipped while the tool's screen is showing that very thing (see `useNotices().watch`). */
  tag?: string
  /** Handed to the tool when the notification is clicked (e.g. which chat room to open). */
  detail?: string
}

export interface BackgroundContext {
  /**
   * A notice card inside the app, always; plus a device notification (over other apps) when Our World is not in front and
   * device notifications are on in the general settings. Clicking either opens the app on this very tool.
   */
  notify(message: { title: string; body: string }, options?: NotifyOptions): void
  /** Internal room server: register shares from app launch so old links keep working. */
  lan: Lan
  /** Activates this tool without showing it, for work the user left to run later. */
  wake(): void
}

export interface MainTool {
  info: ToolInfo
  /** Set when the tool keeps audio files or links to music: they show in the music library. */
  sounds?: SoundProvider
  /** Set when the tool has something new each day to show in the daily notice. */
  brief?: BriefProvider
  /** Only called when the user opens the tool for the first time, so unused tools cost no resources. */
  activate(context: ToolContext): Promise<ToolInstance>
  /** Very light work that must run from app launch, e.g. reminders. */
  background?(context: BackgroundContext): ToolInstance
}
