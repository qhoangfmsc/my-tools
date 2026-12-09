import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import type { EdgeSide, EdgeState } from '../../shared/edge'
import type { Activity } from '../../shared/types'
import { dock, isHovering, nearestSide } from './edge-hover'

const SIZE = { width: 64, height: 60 }
/** Width of the peeking part while hiding; matches the CSS in tab.css. */
const PEEK = 30
const POLL_MS = 80
const DRAG_MS = 16
const TUCK_DELAY_MS = 250
/** If the pointer moves less than this it counts as a click, not a drag. */
const CLICK_SLOP = 5

const placeSchema = z.object({ side: z.enum(['left', 'right']), x: z.number(), y: z.number() })
type Place = z.infer<typeof placeSchema>

/**
 * A small window hugging the left or right screen edge, shown when the app is hidden: half hidden, hovering
 * makes it pop out, clicking reopens the app, dragging moves it. Hover and drag are computed from the pointer position
 * because this window does not hold focus when the mouse is outside.
 */
export class EdgeTab {
  private window: BrowserWindow | null = null
  private timer: NodeJS.Timeout | undefined
  private out = false
  private side: EdgeSide = 'right'
  private leftAt = 0
  private activity: Activity = 'idle'
  private drag: { cursor: Electron.Point; origin: Electron.Rectangle; moved: boolean } | null = null

  constructor(private readonly open: () => void) {
    ipcMain.on('edge:press', (event) => {
      if (event.sender === this.window?.webContents) this.press()
    })
    ipcMain.on('edge:release', (event) => {
      if (event.sender === this.window?.webContents) this.release()
    })
  }

  show(near: Electron.Rectangle): void {
    const bounds = this.restingBounds(near)
    this.out = false
    this.drag = null
    if (!this.window || this.window.isDestroyed()) this.window = this.create(bounds)
    else {
      this.window.setBounds(bounds)
      this.window.showInactive()
      this.send()
    }
    this.watch()
  }

  hide(): void {
    clearInterval(this.timer)
    this.out = false
    this.drag = null
    if (this.window && !this.window.isDestroyed()) {
      this.send()
      this.window.hide()
    }
  }

  setActivity(state: Activity): void {
    this.activity = state
    this.send()
  }

  dispose(): void {
    clearInterval(this.timer)
    if (this.window && !this.window.isDestroyed()) this.window.destroy()
    this.window = null
  }

  private get file() {
    return join(app.getPath('userData'), 'edge-tab.json')
  }

  /** Where the user put it; if never placed, the right edge at the height of the window that was just hidden. */
  private restingBounds(near: Electron.Rectangle): Electron.Rectangle {
    let saved: Place | null
    try {
      saved = placeSchema.parse(JSON.parse(readFileSync(this.file, 'utf8')))
    } catch {
      saved = null
    }
    this.side = saved?.side ?? 'right'
    // The saved display may have been unplugged: take the display nearest to that point.
    const display = saved ? screen.getDisplayNearestPoint({ x: saved.x, y: saved.y }) : screen.getDisplayMatching(near)
    return dock(display.workArea, this.side, saved?.y ?? near.y + near.height / 2 - SIZE.height / 2, SIZE)
  }

  private press() {
    if (!this.window || this.drag) return
    this.drag = { cursor: screen.getCursorScreenPoint(), origin: this.window.getBounds(), moved: false }
    this.watch()
  }

  private release() {
    const drag = this.drag
    if (!this.window || !drag) return
    this.follow()
    this.drag = null
    if (!drag.moved) return this.open()
    const bounds = this.window.getBounds()
    const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
    this.side = nearestSide(area, bounds)
    const resting = dock(area, this.side, bounds.y, SIZE)
    this.window.setBounds(resting)
    const place: Place = { side: this.side, x: resting.x + SIZE.width / 2, y: resting.y }
    writeFileSync(this.file, JSON.stringify(place))
    this.leftAt = 0
    this.setOut(true)
    this.watch()
  }

  private watch() {
    clearInterval(this.timer)
    this.timer = setInterval(() => (this.drag ? this.follow() : this.poll()), this.drag ? DRAG_MS : POLL_MS)
  }

  private follow() {
    if (!this.window || this.window.isDestroyed() || !this.drag) return
    const cursor = screen.getCursorScreenPoint()
    const dx = cursor.x - this.drag.cursor.x
    const dy = cursor.y - this.drag.cursor.y
    if (!this.drag.moved) {
      if (Math.hypot(dx, dy) < CLICK_SLOP) return
      this.drag.moved = true
      this.setOut(true)
    }
    this.window.setBounds({ ...SIZE, x: this.drag.origin.x + dx, y: this.drag.origin.y + dy })
  }

  private create(bounds: Electron.Rectangle): BrowserWindow {
    const window = new BrowserWindow({
      ...bounds,
      ...(process.platform === 'darwin' ? { type: 'panel' as const } : {}),
      frame: false,
      transparent: true,
      hasShadow: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      acceptFirstMouse: true,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      webPreferences: {
        preload: join(import.meta.dirname, '../preload/tab.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    })
    window.setAlwaysOnTop(true, 'floating')
    // A panel floats over fullscreen apps by itself; letting Electron change the process type would make window mode lose its Dock icon.
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true })
    window.webContents.on('did-finish-load', () => this.send())
    window.once('ready-to-show', () => window.showInactive())
    const devUrl = process.env.ELECTRON_RENDERER_URL
    if (devUrl) void window.loadURL(`${devUrl}/tab.html`)
    else void window.loadFile(join(import.meta.dirname, '../renderer/tab.html'))
    return window
  }

  private poll() {
    if (!this.window || this.window.isDestroyed()) return
    const over = isHovering(screen.getCursorScreenPoint(), this.window.getBounds(), this.out, PEEK, this.side)
    if (over) {
      this.leftAt = 0
      if (!this.out) this.setOut(true)
    } else if (this.out) {
      this.leftAt ||= Date.now()
      if (Date.now() - this.leftAt >= TUCK_DELAY_MS) this.setOut(false)
    }
  }

  private setOut(out: boolean) {
    this.out = out
    this.holdFocus(out)
    this.send()
  }

  /**
   * macOS only lets the focused window change the cursor. This is a panel so taking focus does not bring
   * the app forward; when the mouse leaves, focus is handed straight back to the app the user was working in.
   */
  private holdFocus(hold: boolean) {
    if (!this.window || this.window.isDestroyed()) return
    if (hold) this.window.focus()
    else if (this.window.isFocused()) this.window.blur()
  }

  private send() {
    if (this.window && !this.window.isDestroyed()) {
      const state: EdgeState = { out: this.out, side: this.side, dragging: !!this.drag?.moved, activity: this.activity }
      this.window.webContents.send('edge:state', state)
    }
  }
}
