import { create } from 'zustand'
import { rendererTools } from '../../tools/renderer'
import type { ClaudeNeed } from '../shared/claude-recovery'
import { APP_LOCK, isLocked, NO_LOCK, type LockState } from '../shared/lock'
import { DEFAULT_CORE_SETTINGS, SIDE_PANEL_WIDTH, type Activity, type CoreEvent, type CoreSettings, type UpdateStatus } from '../shared/types'
import { core } from './api'
import { playChime } from './notice/chime'
import { record, stepBack, visit, type Screen, type Step } from './navigation'
import { useNotices } from './notice/notices'
import type { ToolModule } from './tool'

interface State {
  screen: Screen
  /** Where the back button leads (see `navigation.ts`). */
  trail: Step[]
  /** The locked tool whose password is being asked for over the current screen. */
  unlocking: string | null
  settings: CoreSettings
  /** The land name currently attached to each mini app. */
  places: Record<string, string>
  lock: LockState
  /** The lock state and settings have been read: until then nothing may assume the app is unlocked. */
  ready: boolean
  update: UpdateStatus | null
  activity: Record<string, Activity>
  /** Tools opened in this run. */
  modules: Record<string, ToolModule>
  opening: string | null
  /** What a clicked notification asked a tool to show (e.g. which chat room); `at` tells repeated clicks apart. */
  opened: { toolId: string; detail: string; at: number } | null
  errors: string[]
  /** The Claude CLI needs the user's help (see `ClaudeHelp`); null when it does not. */
  claudeNeed: ClaudeNeed | null
  /** While the side panel opens or closes: the page keeps this width (px) so it does not jump as the window resizes. */
  frozen: number | null
  /** The side panel is sliding out. */
  panelLeaving: boolean
  /** The side panel is already drawn but hidden while the window grows; it slides in once there is room. */
  panelArriving: boolean
  init(): Promise<void>
  /** The side panel left open last time comes back (unless its tool is locked now). */
  restorePanel(): Promise<void>
  go(screen: Screen): void
  /** One step back: what the tool has open first, then the previous tab or screen. */
  back(): void
  /** A tab of the top bar was chosen: remember the one being left. */
  leaveTab(tab: string, select: (id: string) => void): void
  /** The tab on screen now, so back passes over it. */
  showTab(tab: string): void
  openTool(id: string, detail?: string): Promise<void>
  /** Starts a tool's background part and loads its UI without leaving the current screen; false if it failed or is locked. */
  loadTool(id: string): Promise<boolean>
  /** Opens or closes a tool's side panel (`ToolInfo.panel`); a locked tool asks for its password instead. */
  togglePanel(id: string): Promise<void>
  updateSettings(patch: Partial<CoreSettings>): Promise<void>
  report(error: unknown): void
  dismiss(index: number): void
  handle(event: CoreEvent): void
}

export const errorText = (error: unknown) =>
  String((error as Error)?.message ?? error).replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '')

/** Minimum flight: the first time opening a mini app (it still has to start), and later visits. */
const FIRST_FLIGHT_MS = 2200
const FLIGHT_MS = 1600
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const starting = new Map<string, Promise<ToolModule>>()

/** How long the side panel takes to slide out (matches `.side-panel-out` in index.css). */
const PANEL_OUT_MS = 180
/** A frame this narrow (overlay) has no room beside the page: the panel covers it (matches index.css). */
const PANEL_COVERS = '(max-width: 760px)'
let panelMoving = false
/** The tab of the top bar on screen, when it has tabs. */
let tabShown = ''

async function startTool(id: string): Promise<ToolModule> {
  const tool = rendererTools.find((t) => t.info.id === id)
  if (!tool) throw new Error(`Không có mini app "${id}"`)
  await core.tools.open(id)
  const module = await tool.load()
  await module.start()
  return module
}

export const useCore = create<State>((set, get) => ({
  screen: { name: 'home' },
  trail: [],
  unlocking: null,
  settings: DEFAULT_CORE_SETTINGS,
  places: {},
  lock: NO_LOCK,
  ready: false,
  update: null,
  activity: {},
  modules: {},
  opening: null,
  opened: null,
  errors: [],
  claudeNeed: null,
  frozen: null,
  panelLeaving: false,
  panelArriving: false,

  async init() {
    try {
      set({ lock: await core.lock.state(), settings: await core.settings.get(), activity: await core.tools.activity(), update: await core.update.check() })
      set({ ready: true })
      // Behind the app's lock nothing starts; unlocking brings the panel back.
      if (!isLocked(get().lock, APP_LOCK)) await get().restorePanel()
    } catch (error) {
      get().report(error)
    }
  },

  async restorePanel() {
    const panel = get().settings.sidePanel
    if (panel && !(await get().loadTool(panel))) await get().updateSettings({ sidePanel: null })
    else if (panel) void core.window.sidePanel(true).catch(() => {})
  },

  go: (screen) => set((s) => ({ screen, trail: visit(s.trail, s.screen, screen), unlocking: null })),

  back() {
    const { screen, trail, modules, lock, opening, unlocking } = get()
    if (opening || isLocked(lock, APP_LOCK)) return
    if (unlocking) return set({ unlocking: null })
    const locked = screen.name === 'tool' && isLocked(lock, screen.id)
    if (screen.name === 'tool' && !locked && modules[screen.id]?.escape?.()) return
    const next = stepBack(trail, screen, tabShown, locked)
    set({ trail: next.trail, ...(next.screen && { screen: next.screen }) })
    next.tab?.select(next.tab.id)
  },

  leaveTab: (tab, select) => set((s) => ({ trail: record(s.trail, { screen: s.screen, tab: { id: tab, select } }) })),
  showTab: (tab) => {
    tabShown = tab
  },

  async openTool(id, detail) {
    if (detail) set({ opened: { toolId: id, detail, at: Date.now() } })
    // A clicked notification while the app is locked: the lock screen stays in front.
    if (isLocked(get().lock, APP_LOCK)) return
    const here = get().screen
    // Locked: the password is asked for right here (a locked screen already asks), and unlocking is what starts the tool.
    if (isLocked(get().lock, id)) {
      if (here.name !== 'tool' || here.id !== id) set({ unlocking: id })
      return
    }
    const loaded = get().modules[id]
    // Already standing in that app so there is nowhere to fly.
    if (loaded && here.name === 'tool' && here.id === id) return
    if (get().opening) return
    set({ opening: id })
    try {
      let work = starting.get(id)
      if (!work) starting.set(id, (work = startTool(id)))
      // The waiting screen shows long enough to be seen, not flash and vanish.
      const [module] = await Promise.all([work, pause(loaded ? FLIGHT_MS : FIRST_FLIGHT_MS)])
      set((s) => ({ modules: { ...s.modules, [id]: module } }))
      get().go({ name: 'tool', id })
    } catch (error) {
      starting.delete(id)
      get().report(error)
    } finally {
      set({ opening: null })
    }
  },

  async loadTool(id) {
    if (get().modules[id]) return true
    if (isLocked(get().lock, id)) return false
    try {
      let work = starting.get(id)
      if (!work) starting.set(id, (work = startTool(id)))
      const module = await work
      set((s) => ({ modules: { ...s.modules, [id]: module } }))
      return true
    } catch (error) {
      starting.delete(id)
      get().report(error)
      return false
    }
  },

  async togglePanel(id) {
    if (panelMoving) return
    const open = get().settings.sidePanel === id
    if (!open && isLocked(get().lock, id)) return get().openTool(id)
    if (!open && !(await get().loadTool(id))) return
    panelMoving = true
    try {
      // The page keeps its width while the window resizes, so only the panel moves: in on opening, out before closing.
      const overlay = window.matchMedia(PANEL_COVERS).matches
      if (!open) {
        // Drawn (hidden) first, so building it does not compete with the window animation; it slides in afterwards.
        set((s) => ({ frozen: window.innerWidth, panelArriving: true, settings: { ...s.settings, sidePanel: id } }))
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        await core.window.sidePanel(true).catch(() => false)
      } else {
        set({ panelLeaving: true })
        await pause(PANEL_OUT_MS)
        set({ frozen: window.innerWidth - (overlay ? 0 : SIDE_PANEL_WIDTH) })
        await core.window.sidePanel(false).catch(() => false)
        set((s) => ({ settings: { ...s.settings, sidePanel: null }, panelLeaving: false }))
      }
    } finally {
      set({ frozen: null, panelLeaving: false, panelArriving: false })
      panelMoving = false
    }
    await get().updateSettings({ sidePanel: open ? null : id })
  },

  async updateSettings(patch) {
    try {
      set({ settings: await core.settings.update(patch) })
    } catch (error) {
      get().report(error)
    }
  },

  report: (error) => set((s) => ({ errors: [...s.errors.filter((e) => e !== errorText(error)), errorText(error)].slice(-3) })),
  dismiss: (index) => set((s) => ({ errors: s.errors.filter((_, i) => i !== index) })),

  handle(event) {
    if (event.type === 'update') set({ update: event.status })
    else if (event.type === 'lock') set({ lock: event.state })
    else if (event.type === 'open-tool') void get().openTool(event.toolId, event.detail)
    else if (event.type === 'chime') playChime()
    else if (event.type === 'claude-help') set({ claudeNeed: event.need })
    else if (event.type === 'notice') {
      const { toolId, detail } = event
      useNotices.getState().push([{ title: event.title, body: event.body, tag: event.tag, open: () => void get().openTool(toolId, detail) }], event.chime)
    }
    else if (event.type === 'activity') set((s) => ({ activity: { ...s.activity, [event.toolId]: event.state } }))
  }
}))

export const reportError = (error: unknown) => useCore.getState().report(error)

export const isBusy = (s: State) => Object.values(s.activity).some((a) => a !== 'idle')
