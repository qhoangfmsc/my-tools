import type { Folder, Places } from './arrange'
import type { ClaudeNeed } from './claude-recovery'
import type { LockState } from './lock'

/** window: the normal app window; overlay: a small always-on-top frame, which becomes a screen-edge tab when hidden. */
export type WindowMode = 'window' | 'overlay'

/** Work a tool is doing in the background: decides the badge on the edge tab, the label on Home and blocks updates. */
export type Activity = 'idle' | 'recording' | 'processing'

/** Festival decoration for the home page greeting scene and the transition screen when opening a mini app. */
export const EFFECTS = ['none', 'lunar-new-year', 'mid-autumn', 'halloween', 'noel', 'snow'] as const
export type Effect = (typeof EFFECTS)[number]

export interface CoreSettings {
  windowMode: WindowMode
  shortcutToggle: string
  /** Mini apps that are starred. */
  starredTools: string[]
  /** Folders on the greeting screen, not counting the "All" folder. */
  folders: Folder[]
  /** Folders and the order of each mini app. */
  appPlaces: Places
  effect: Effect
  /** Notifications also show on the device (over other apps) while Our World is not in front; in-app cards always show. */
  deviceNotices: boolean
  /** The mini app whose side panel is open on the right (see `ToolInfo.panel`); null when closed. */
  sidePanel: string | null
}

export const DEFAULT_CORE_SETTINGS: CoreSettings = {
  windowMode: 'window',
  shortcutToggle: 'Control+Shift+T',
  starredTools: [],
  folders: [],
  appPlaces: {},
  effect: 'none',
  deviceNotices: false,
  sidePanel: null
}

/** Width (px) of the side panel docked to the right of every screen (see `ToolInfo.panel`). */
export const SIDE_PANEL_WIDTH = 500

export interface Diagnostic {
  name: string
  status: 'ready' | 'missing' | 'setup'
  detail: string
  fix?: string
}

export interface ShortcutStatus {
  /** "core" or a tool id. */
  group: string
  action: string
  accelerator: string
  ok: boolean
}

/** Disk space the app takes, in bytes. */
export interface StorageSize {
  /** The installed app bundle; null in the dev build. */
  app: number | null
  /** Data folder: the database, models, recordings, cache. */
  data: number
}

/** One mini app's data, in bytes. */
export interface ToolStorage {
  id: string
  name: string
  /** Database: the app's own tables and settings. */
  database: number
  /** Separate files: images, audio, recordings… */
  files: number
  total: number
}

export interface StorageBreakdown {
  /** The installed app bundle; null in the dev build. */
  app: number | null
  tools: ToolStorage[]
  /** The part belonging to no mini app: shared models, shared database, cache. */
  shared: { label: string; bytes: number }[]
  /** App bundle + data folder: exactly the number shown in Settings. */
  total: number
}

/** What an update brings: the user's notes, the changed files by part of the app, and whether the database changes. */
export interface UpdateChanges {
  notes: string[]
  areas: { name: string; files: { path: string; mark: string }[] }[]
  data: boolean
}

export interface UpdateStatus {
  /** unsupported: dev build, or the project folder was not found. */
  state: 'unsupported' | 'current' | 'available' | 'updating' | 'failed'
  version: string
  builtAt: string
  error: string | null
  /** Changes that can do harm when they run, to be read before updating; `reviewId` names exactly this list. */
  review: string[]
  reviewId: string
  changes: UpdateChanges
}

/** user: the installed app. dev: the source running live from the project folder, which reloads itself on every edit. */
export type RunMode = 'user' | 'dev'

export interface ModeStatus {
  mode: RunMode
  /** The other mode can be opened from here (dev needs the project folder with its dependencies; user needs the installed app). */
  canSwitch: boolean
}

export type CoreEvent =
  | { type: 'lock'; state: LockState }
  | { type: 'update'; status: UpdateStatus }
  | { type: 'activity'; toolId: string; state: Activity }
  /** The user clicked a tool's notification; `detail` says what to show in it (e.g. a chat room). */
  | { type: 'open-tool'; toolId: string; detail?: string }
  /** A tool's notification while the app is in front: shown as a card inside the app. */
  | { type: 'notice'; toolId: string; title: string; body: string; tag?: string; detail?: string; chime: boolean }
  /** Ring the notice sound (an operating system notification was just shown). */
  | { type: 'chime' }
  /** The main window was just hidden or shown, so the UI can pause animations when nobody sees them. */
  | { type: 'window'; shown: boolean }
  /** The Claude CLI is missing or signed out and a job is waiting for the user's fix; null when nothing waits any more. */
  | { type: 'claude-help'; need: ClaudeNeed | null }
