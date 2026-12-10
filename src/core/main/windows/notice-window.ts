import { BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'node:path'
import { z } from 'zod'
import type { DesktopNotice } from '../../shared/notice-window'

/** Room for two cards with their shadow; the empty part lets clicks through. */
const SIZE = { width: 360, height: 190 }
const MARGIN = 8

/**
 * Notices in the top-right corner of the screen, floating over other apps, for when the operating system refuses
 * notifications (macOS blocks them for apps without an Apple developer signature). Shows the same cards as inside the app;
 * clicking one opens the app at what it is about.
 */
export class NoticeWindow {
  private window: BrowserWindow | null = null
  private ready: Promise<void> | null = null
  private clicks = new Map<number, () => void>()
  private nextId = 0

  constructor() {
    ipcMain.on('notice:open', (event, id: unknown) => {
      if (event.sender !== this.window?.webContents) return
      const parsed = z.number().int().safeParse(id)
      if (parsed.success) this.clicks.get(parsed.data)?.()
    })
    ipcMain.on('notice:hover', (event, over: unknown) => {
      if (event.sender === this.window?.webContents) this.window.setIgnoreMouseEvents(over !== true, { forward: true })
    })
    ipcMain.on('notice:empty', (event) => {
      if (event.sender !== this.window?.webContents) return
      this.window.hide()
      this.clicks.clear()
    })
  }

  show(notice: Omit<DesktopNotice, 'id'>, onClick: () => void): void {
    const id = ++this.nextId
    this.clicks.set(id, onClick)
    const window = this.open()
    void this.ready?.then(() => {
      if (window.isDestroyed()) return
      window.setBounds(this.bounds())
      if (!window.isVisible()) window.showInactive()
      window.webContents.send('notice:show', { id, ...notice } satisfies DesktopNotice)
    })
  }

  dispose(): void {
    this.window?.destroy()
    this.window = null
  }

  /** Top-right of the screen the pointer is on, under the menu bar. */
  private bounds(): Electron.Rectangle {
    const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
    return { ...SIZE, x: area.x + area.width - SIZE.width - MARGIN, y: area.y + MARGIN }
  }

  private open(): BrowserWindow {
    if (this.window && !this.window.isDestroyed()) return this.window
    const window = new BrowserWindow({
      ...this.bounds(),
      ...(process.platform === 'darwin' ? { type: 'panel' as const } : {}),
      frame: false,
      transparent: true,
      hasShadow: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      focusable: false,
      acceptFirstMouse: true,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      webPreferences: {
        preload: join(import.meta.dirname, '../preload/notice.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        // It must ring even though it never takes focus.
        autoplayPolicy: 'no-user-gesture-required'
      }
    })
    window.setAlwaysOnTop(true, 'pop-up-menu')
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true })
    window.setIgnoreMouseEvents(true, { forward: true })
    this.ready = new Promise((resolve) => window.webContents.once('did-finish-load', () => resolve()))
    const devUrl = process.env.ELECTRON_RENDERER_URL
    if (devUrl) void window.loadURL(`${devUrl}/notice.html`)
    else void window.loadFile(join(import.meta.dirname, '../renderer/notice.html'))
    this.window = window
    return window
  }
}
