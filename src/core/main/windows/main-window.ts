import { app, BrowserWindow, desktopCapturer, nativeTheme, screen, session, shell } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { WindowMode } from '../../shared/types'
import { appIcon } from './icons'

/** Mỗi chế độ nhớ vị trí và kích thước riêng. */
const MODES = {
  overlay: { file: 'window-phone.json', min: [400, 560], max: [560, 10000] },
  // Phải đặt giới hạn thật lớn: (0, 0) không gỡ được giới hạn của chế độ overlay trên macOS.
  window: { file: 'window-main.json', min: [850, 700], max: [10000, 10000] }
} as const

function savedBounds(mode: WindowMode): Electron.Rectangle {
  const { workArea } = screen.getPrimaryDisplay()
  // Cửa sổ thường mở gọn đúng cỡ nhỏ nhất; overlay thì cao hết màn hình, tối đa 780.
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

/** Cửa sổ chính, đổi qua lại hai chế độ tại chỗ nên đang ghi âm không bị ngắt. */
export class MainWindow {
  readonly window: BrowserWindow
  private saveTimer: NodeJS.Timeout | undefined
  /** Cỡ cũ của cửa sổ khi một tool đang phóng nó to ra; null là chưa phóng. */
  private restore: Electron.Rectangle | null = null

  constructor(public mode: WindowMode, isQuitting: () => boolean, hold: Promise<void> = Promise.resolve(), onShown: () => void = () => {}) {
    nativeTheme.themeSource = 'light'
    this.window = new BrowserWindow({
      ...savedBounds(mode),
      // Giữ khung hệ thống nhưng giấu thanh tiêu đề; ba nút đỏ vàng xanh chỉ hiện ở chế độ cửa sổ.
      titleBarStyle: 'hidden',
      trafficLightPosition: { x: 16, y: 21 },
      backgroundColor: '#f5f6f8',
      // Windows/Linux dùng cho cửa sổ và thanh tác vụ; macOS lấy từ bản đóng gói.
      icon: appIcon(),
      show: false,
      webPreferences: {
        preload: join(import.meta.dirname, '../preload/index.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        // Ghi âm vẫn phải chạy khi cửa sổ bị ẩn.
        backgroundThrottling: false
      }
    })
    this.configure()
    // Mở app thì cửa sổ thường luôn về cỡ mặc định, ra giữa màn hình chính. Overlay vẫn ở chỗ người dùng đặt.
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
    // Hiện cửa sổ khi giao diện đã vẽ xong và màn khởi động (nếu có) đã hiện đủ lâu.
    const painted = new Promise<void>((resolve) => window.once('ready-to-show', () => resolve()))
    void Promise.all([painted, hold]).then(() => {
      window.show()
      onShown()
    })
    window.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://')) void shell.openExternal(url)
      return { action: 'deny' }
    })
    window.webContents.on('will-navigate', (e) => e.preventDefault())

    const devUrl = process.env.ELECTRON_RENDERER_URL
    if (devUrl) void window.loadURL(devUrl)
    else void window.loadFile(join(import.meta.dirname, '../renderer/index.html'))
  }

  /** Không dùng window.center(): trên macOS nó đặt cửa sổ lệch lên trên. */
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
   * Tool cần cửa sổ rộng hơn thì phóng to (không bao giờ thu nhỏ, không vượt màn hình) và nhớ cỡ cũ; ra khỏi tool thì trả về.
   * Chỉ áp dụng cho chế độ cửa sổ thường đang không toàn màn hình hay phóng đại.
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

  setMode(mode: WindowMode): void {
    if (mode === this.mode) return
    this.outOfFullScreen(() => {
      clearTimeout(this.saveTimer)
      this.save()
      this.restore = null
      this.mode = mode
      if (this.window.isMaximized()) this.window.unmaximize()
      this.configure()
      this.show()
    })
  }

  /** Ẩn hay đổi chế độ khi đang toàn màn hình sẽ để lại một màn đen, nên thoát toàn màn hình trước. */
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
    // Lấy trước: đặt giới hạn kích thước có thể tự làm đổi kích thước hiện tại.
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
    // Cửa sổ nổi trên app toàn màn hình khiến macOS giấu icon Dock; chế độ thường phải có lại.
    if (!overlay) void app.dock?.show()
  }
}

export function configurePermissions(): void {
  // clipboard-sanitized-write: cho các nút Sao chép. Không cho đọc clipboard.
  // fullscreen: cho chế độ trình chiếu (`element.requestFullscreen()`).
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
