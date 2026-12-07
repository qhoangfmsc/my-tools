import { BrowserWindow, screen } from 'electron'
import { splashImage } from './icons'

const SIZE = 280

/**
 * Màn khởi động kiểu phần mềm âm nhạc: chỉ một hình Clove giữa màn hình, không khung, không nền.
 * `ready` xong sau `minMs` kể từ lúc hiện, để màn chờ luôn đủ lâu cho người dùng thấy.
 */
export function showSplash(minMs: number) {
  const { workArea } = screen.getPrimaryDisplay()
  const window = new BrowserWindow({
    width: SIZE, height: SIZE,
    x: workArea.x + Math.round((workArea.width - SIZE) / 2),
    y: workArea.y + Math.round((workArea.height - SIZE) / 2),
    frame: false, transparent: true, hasShadow: false, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, focusable: false,
    alwaysOnTop: true, show: false, backgroundColor: '#00000000'
  })
  window.setIgnoreMouseEvents(true)
  // Không đọc được hình thì thà bỏ qua màn khởi động còn hơn hiện một khung ảnh lỗi.
  const picture = splashImage()
  if (picture.isEmpty()) {
    window.destroy()
    return { ready: Promise.resolve(), close() {} }
  }
  const image = picture.toDataURL()
  const html = `<!doctype html><meta charset="utf-8"><style>
    html, body { margin: 0; height: 100%; background: transparent; overflow: hidden; display: grid; place-items: center; }
    img { width: 220px; height: 220px; animation: in 0.5s ease-out, breathe 1.6s ease-in-out 0.5s infinite; }
    @keyframes in { from { opacity: 0; transform: scale(0.85); } }
    @keyframes breathe { 50% { transform: scale(1.05); } }
  </style><img src="${image}">`
  void window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
  window.once('ready-to-show', () => window.showInactive())
  return {
    /** Đã hiện đủ `minMs` chưa. */
    ready: new Promise<void>((resolve) => setTimeout(resolve, minMs)),
    close() {
      if (!window.isDestroyed()) window.close()
    }
  }
}
