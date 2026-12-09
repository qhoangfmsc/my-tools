import { BrowserWindow, screen } from 'electron'
import { DIVE_MS, FADE_MS, globeHtml } from './globe'

/**
 * Splash screen: a tiny planet in the middle of the screen on a transparent window covering the whole display, not blocking the mouse.
 * `ready` completes `minMs` after the image appears; `dive` runs the ending that leads into the app window; `close` fades out.
 */
export function showSplash(minMs: number) {
  const window = new BrowserWindow({
    ...screen.getPrimaryDisplay().workArea,
    frame: false, transparent: true, hasShadow: false, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, focusable: false,
    alwaysOnTop: true, show: false, backgroundColor: '#00000000'
  })
  window.setIgnoreMouseEvents(true)
  // It must sit above even the overlay window so the app shows up behind it while fading out.
  window.setAlwaysOnTop(true, 'pop-up-menu')
  void window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(globeHtml())}`)
  // Timed from when the user sees the image, not from when loading starts.
  const ready = new Promise<void>((resolve) => window.once('ready-to-show', () => {
    window.showInactive()
    setTimeout(resolve, minMs)
  }))
  const run = (script: string) => window.webContents.executeJavaScript(script).catch(() => {})
  return {
    ready,
    async dive(target: Electron.Rectangle) {
      if (window.isDestroyed()) return
      const own = window.getBounds()
      const to = { x: target.x - own.x, y: target.y - own.y, width: target.width, height: target.height }
      // If the app is on another display there is no gate to stretch toward.
      const inside = to.x >= 0 && to.y >= 0 && to.x + to.width <= own.width && to.y + to.height <= own.height
      // Fallback timer: a glitchy animation must not hold the app back.
      await Promise.race([run(`dive(${JSON.stringify(inside ? to : null)})`), new Promise((resolve) => setTimeout(resolve, DIVE_MS + 500))])
    },
    close() {
      if (window.isDestroyed()) return
      void run("document.body.classList.add('bye')")
      setTimeout(() => !window.isDestroyed() && window.close(), FADE_MS)
    }
  }
}
