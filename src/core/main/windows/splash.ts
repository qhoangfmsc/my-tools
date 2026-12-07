import { BrowserWindow, screen } from 'electron'
import { DIVE_MS, FADE_MS, globeHtml } from './globe'

/**
 * Màn khởi động: hành tinh tí hon giữa màn hình trên một cửa sổ trong suốt phủ cả màn, không chặn chuột.
 * `ready` xong sau `minMs` kể từ lúc hình hiện ra; `dive` chạy đoạn kết dẫn vào cửa sổ app; `close` mờ dần.
 */
export function showSplash(minMs: number) {
  const window = new BrowserWindow({
    ...screen.getPrimaryDisplay().workArea,
    frame: false, transparent: true, hasShadow: false, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, focusable: false,
    alwaysOnTop: true, show: false, backgroundColor: '#00000000'
  })
  window.setIgnoreMouseEvents(true)
  // Phải nằm trên cả cửa sổ overlay thì app mới hiện ra phía sau lúc mờ dần.
  window.setAlwaysOnTop(true, 'pop-up-menu')
  void window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(globeHtml())}`)
  // Tính giờ từ lúc người dùng thấy hình, không phải lúc bắt đầu nạp.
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
      // App nằm ở màn hình khác thì không có cổng để giãn tới.
      const inside = to.x >= 0 && to.y >= 0 && to.x + to.width <= own.width && to.y + to.height <= own.height
      // Hẹn giờ dự phòng: hoạt ảnh trục trặc cũng không được giữ app lại.
      await Promise.race([run(`dive(${JSON.stringify(inside ? to : null)})`), new Promise((resolve) => setTimeout(resolve, DIVE_MS + 500))])
    },
    close() {
      if (window.isDestroyed()) return
      void run("document.body.classList.add('bye')")
      setTimeout(() => !window.isDestroyed() && window.close(), FADE_MS)
    }
  }
}
