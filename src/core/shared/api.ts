import type { LockOptions, LockState } from './lock'
import type { PermissionPane } from './permissions'
import type { Usage } from './usage'
import type { Activity, CoreEvent, CoreSettings, Diagnostic, ModeStatus, RunMode, ShortcutStatus, StorageBreakdown, StorageSize, UpdateStatus } from './types'

export interface CoreApi {
  tools: {
    /** Starts the tool's background part (first time only). */
    open(id: string): Promise<void>
    activity(): Promise<Record<string, Activity>>
  }
  /** Locks a tool with a password. Commands that change state return the new state. */
  lock: {
    state(): Promise<LockState>
    set(id: string, password: string, options: LockOptions): Promise<LockState>
    remove(id: string, password: string): Promise<LockState>
    unlock(id: string, password: string): Promise<LockState>
    touch(id: string): Promise<void>
    leave(id: string): Promise<LockState>
    lockNow(id: string): Promise<LockState>
    reset(next: string): Promise<LockState>
  }
  settings: {
    get(): Promise<CoreSettings>
    update(patch: Partial<CoreSettings>): Promise<CoreSettings>
    shortcuts(): Promise<ShortcutStatus[]>
  }
  diagnostics: { run(): Promise<Diagnostic[]> }
  /** The buttons of the card that appears when the Claude CLI is missing or signed out; the work that was waiting runs again by itself. */
  claude: {
    /** Opens a file picker for the `claude` file; false if the user closed it. */
    locate(): Promise<boolean>
    /** Runs `claude auth login` and resolves once signed in. */
    login(): Promise<void>
    /** Closes the card; the waiting work fails with its original error. */
    dismiss(): Promise<void>
  }
  storage: { size(): Promise<StorageSize>; tools(): Promise<StorageBreakdown> }
  update: {
    check(): Promise<UpdateStatus>
    /** `seen` is the `reviewId` the user has read; anything newer is refused. */
    install(rebuild?: boolean, seen?: string): Promise<void>
  }
  /** Which copy is running and a way to swap it for the other one (the app closes and the other opens). */
  mode: {
    get(): Promise<ModeStatus>
    switchTo(mode: RunMode): Promise<void>
  }
  system: {
    /** Resources the app is using; see `UsagePanel`. */
    usage(): Promise<Usage>
  }
  window: {
    hide(): Promise<void>
    /** Enlarges the normal window to this size (never shrinks); null restores the old size. */
    fit(size: { width: number; height: number } | null): Promise<void>
    /** Grows the normal window to make room for the side panel (true) or gives that room back (false); resolves after the resize, true if the window changed. */
    sidePanel(open: boolean): Promise<boolean>
  }
  permissions: {
    openSettings(pane: PermissionPane): Promise<void>
    /** Asks for macOS microphone permission; false if refused. Usually not called directly: `openMic` handles it. */
    askMicrophone(): Promise<boolean>
    /** Sends a test device notification; tells whether the system showed it or Our World's own corner card did. */
    testNotification(): Promise<'system' | 'corner'>
  }
  onEvent(listener: (event: CoreEvent) => void): () => void
}
