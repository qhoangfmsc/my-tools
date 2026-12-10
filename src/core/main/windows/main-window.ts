import { app, BrowserWindow, desktopCapturer, nativeTheme, screen, session, shell } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { WindowMode } from '../../shared/types'
import { appIcon } from './icons'

/** Each mode remembers its own position and size. */
const MODES = {
  overlay: { file: 'window-phone.json', min: [400, 560], max: [560, 10000] },
  // The limit must be set really large: (0, 0) does not remove the overlay mode's limit on macOS.
  window: { file: 'window-main.json', min: [850, 700], max: [10000, 10000] }
} as const

function savedBounds(mode: WindowMode): Electron.Rectangle {
  const { workArea } = screen.getPrimaryDisplay()
  // The normal window opens compact at exactly the minimum size; the overlay is full screen height, at most 780.
  const [width, height] = MODES.window.min
  const phoneHeight = Math.min(780, workArea.height - 40)
  const fallback = mode === 'overlay'
    ? { width: 400, height: phoneHeight, x: workArea.x + workArea.width - 420, y: workArea.y + 20 }
    : { width, height, x: workArea.x + Math.round((workArea.width - width) / 2), y: workArea.y + Math.round((workArea.height - height) / 2) }
  try {
    const b = JSON.parse(readFileSync(join(app.getPath('userData'), MODES[mode].file), 'utf8')) as Electron.Rectangle
    const area = screen.getDisplayMatching(b).workArea
    const visible = b.x < area.x + area.width - 40 && b.x + b.width > area.x + 40 && b.y >= area.y - 10 && b.y < area.y + area.height - 40
    return visible ? b : fallback
  } catch {
    return fallback
  }
}

/** The main window, switching between the two modes in place so an ongoing recording is not interrupted. */

/** Links the app may hand to the default browser: any https page, or plain http on this home network (chat-room share links). */
function opensInBrowser(url: string): boolean {
  if (url.startsWith('https://')) return true
  if (!url.startsWith('http://')) return false
  const host = new URL(url).hostname
  return host === 'localhost' || /^(127|10)\.\d+\.\d+\.\d+$/.test(host) || /^192\.168\.\d+\.\d+$/.test(host) || /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host)
}
export class MainWindow {
  readonly window: BrowserWindow
  private saveTimer: NodeJS.Timeout | undefined
  /** The window's previous size while a tool is enlarging it; null means not enlarged. */
  private restore: Electron.Rectangle | null = null
  /** Width the window actually grew to make room for the side panel (0: not grown), given back when the panel closes. */
  private grown = 0

  constructor(public mode: WindowMode, isQuitting: () => boolean, hold: Promise<void> = Promise.resolve(), onShown: () => void = () => {}) {
    nativeTheme.themeSource = 'light'
    this.window = new BrowserWindow({
      ...savedBounds(mode),
      // Keeps the system frame but hides the title bar; the three traffic-light buttons only show in window mode.
      titleBarStyle: 'hidden',
      trafficLightPosition: { x: 16, y: 21 },
      backgroundColor: '#f5f6f8',
      // Windows/Linux use it for the window and taskbar; macOS takes it from the packaged build.
      icon: appIcon(),
      show: false,
      webPreferences: {
        preload: join(import.meta.dirname, '../preload/index.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        // Recording must keep running while the window is hidden.
        backgroundThrottling: false
      }
    })
    this.configure()
    // When the app opens, the normal window always returns to the default size, centred on the main display. The overlay stays where the user put it.
    if (mode === 'window') this.centre()

    const window = this.window
    const scheduleSave = () => {
      clearTimeout(this.saveTimer)
      this.saveTimer = setTimeout(() => this.save(), 400)
    }
    window.on('moved', scheduleSave)
    window.on('resized', scheduleSave)
    window.on('close', (event) => {
      if (isQuitting()) return
      event.preventDefault()
      this.hide()
    })
    // Shows the window once the UI has painted and the splash (if any) has been visible long enough.
    const painted = new Promise<void>((resolve) => window.once('ready-to-show', () => resolve()))
    void Promise.all([painted, hold]).then(() => {
      window.show()
      onShown()
    })
    window.webContents.setWindowOpenHandler(({ url }) => {
      if (opensInBrowser(url)) void shell.openExternal(url)
      return { action: 'deny' }
    })
    window.webContents.on('will-navigate', (e) => e.preventDefault())

    const devUrl = process.env.ELECTRON_RENDERER_URL
    if (devUrl) void window.loadURL(devUrl)
    else void window.loadFile(join(import.meta.dirname, '../renderer/index.html'))
  }

  /** Do not use window.center(): on macOS it places the window too high. */
  private centre() {
    const { workArea } = screen.getPrimaryDisplay()
    const [width, height] = MODES.window.min
    this.window.setBounds({
      width, height,
      x: workArea.x + Math.max(0, Math.round((workArea.width - width) / 2)),
      y: workArea.y + Math.max(0, Math.round((workArea.height - height) / 2))
    })
  }

  show(): void {
    if (this.window.isMinimized()) this.window.restore()
    this.window.show()
  }

  hide(): void {
    this.outOfFullScreen(() => this.window.hide())
  }

  toggle(): void {
    if (this.window.isVisible() && !this.window.isMinimized()) this.hide()
    else this.show()
  }

  /**
   * A tool needing a wider window enlarges it (never shrinks, never exceeds the screen) and remembers the old size; leaving the tool restores it.
   * Only applies to the normal window mode when not fullscreen or zoomed.
   */
  fit(size: { width: number; height: number } | null): void {
    const window = this.window
    if (!size) {
      if (this.restore && !window.isFullScreen() && !window.isMaximized()) window.setBounds(this.restore, true)
      this.restore = null
      return
    }
    if (this.mode !== 'window' || window.isFullScreen() || window.isMaximized()) return
    const current = window.getNormalBounds()
    const area = screen.getDisplayMatching(current).workArea
    const width = Math.min(Math.max(current.width, size.width), area.width)
    const height = Math.min(Math.max(current.height, size.height), area.height)
    if (width === current.width && height === current.height) return
    this.restore ??= current
    const x = Math.min(Math.max(current.x - Math.round((width - current.width) / 2), area.x), area.x + area.width - width)
    const y = Math.min(Math.max(current.y - Math.round((height - current.height) / 2), area.y), area.y + area.height - height)
    window.setBounds({ x, y, width, height }, true)
  }

  /**
   * Makes room for the side panel: the normal window grows by `width` to the right (shifting left at the screen edge) so the page keeps
   * its size; `0` gives the room back. Overlay, fullscreen and zoomed windows do not change: the panel takes room from the page there.
   * Resolves once the (animated) resize has finished, true if the window changed size.
   */
  async sidePanel(width: number): Promise<boolean> {
    const window = this.window
    if (this.mode !== 'window' || window.isFullScreen() || window.isMaximized()) {
      if (!width) this.grown = 0
      return false
    }
    if (width ? this.grown > 0 : this.grown === 0) return false
    const current = window.getNormalBounds()
    const area = screen.getDisplayMatching(current).workArea
    const next = width
      ? Math.min(current.width + width, area.width)
      : Math.max(current.width - this.grown, MODES.window.min[0])
    const change = next - current.width
    this.grown = width ? change : 0
    if (!change) return false
    if (this.restore) this.restore = { ...this.restore, width: this.restore.width + change }
    const x = Math.max(area.x, Math.min(current.x, area.x + area.width - next))
    window.setBounds({ ...current, x, width: next }, true)
    // macOS animates the resize; the page stays frozen until it is done, so wait for the final width (or give up after a moment).
    for (let waited = 0; waited < 600 && window.getBounds().width !== next; waited += 20) await new Promise((r) => setTimeout(r, 20))
    return true
  }

  setMode(mode: WindowMode): void {
    if (mode === this.mode) return
    this.outOfFullScreen(() => {
      clearTimeout(this.saveTimer)
      this.save()
      this.restore = null
      this.grown = 0
      this.mode = mode
      if (this.window.isMaximized()) this.window.unmaximize()
      this.configure()
      this.show()
    })
  }

  /** Hiding or switching modes while fullscreen leaves a black screen, so leave fullscreen first. */
  private outOfFullScreen(then: () => void) {
    if (!this.window.isFullScreen()) return then()
    this.window.once('leave-full-screen', then)
    this.window.setFullScreen(false)
  }

  private save() {
    if (this.window.isDestroyed() || this.window.isFullScreen()) return
    writeFileSync(join(app.getPath('userData'), MODES[this.mode].file), JSON.stringify(this.restore ?? this.window.getNormalBounds()))
  }

  private configure() {
    const window = this.window
    const overlay = this.mode === 'overlay'
    const { min, max } = MODES[this.mode]
    // Read first: setting a size limit can change the current size by itself.
    const bounds = savedBounds(this.mode)
    window.setMaximumSize(10000, 10000)
    window.setMinimumSize(min[0], min[1])
    window.setMaximumSize(max[0], max[1])
    window.setBounds(bounds)
    window.setFullScreenable(!overlay)
    window.setMaximizable(!overlay)
    if (process.platform === 'darwin') window.setWindowButtonVisibility(!overlay)
    window.setAlwaysOnTop(overlay, 'floating')
    window.setVisibleOnAllWorkspaces(overlay, { visibleOnFullScreen: overlay })
    // A window floating over a fullscreen app makes macOS hide the Dock icon; normal mode must get it back.
    if (!overlay) void app.dock?.show()
  }
}

export function configurePermissions(): void {
  // clipboard-sanitized-write: for the Copy buttons. Reading the clipboard is not allowed.
  // fullscreen: for presentation mode (`element.requestFullscreen()`).
  const allowed = new Set(['media', 'display-capture', 'clipboard-sanitized-write', 'fullscreen'])
  session.defaultSession.setPermissionRequestHandler((_, permission, callback) => callback(allowed.has(permission)))
  session.defaultSession.setPermissionCheckHandler((_, permission) => allowed.has(permission))
  session.defaultSession.setDisplayMediaRequestHandler(async (_, callback) => {
    try {
      const [source] = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } })
      callback({ video: source, audio: 'loopback' })
    } catch {
      callback({})
    }
  })
}
