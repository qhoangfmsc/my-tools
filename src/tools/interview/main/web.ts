import { BrowserWindow, session } from 'electron'

const TIMEOUT_MS = 25_000
/** Chờ thêm sau khi tải xong, cho các trang dựng nội dung bằng JavaScript. */
const SETTLE_MS = 2500

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Mở link trong một cửa sổ ẩn bị cô lập (sandbox, phiên riêng không lưu, không quyền,
 * không tải file) rồi lấy phần chữ hiển thị trên trang.
 */
export async function readPage(url: string): Promise<string> {
  if (!/^https?:$/.test(new URL(url).protocol)) throw new Error('Chỉ đọc được link http hoặc https')
  const isolated = session.fromPartition('interview-jd')
  isolated.setPermissionRequestHandler((_, __, callback) => callback(false))
  isolated.removeAllListeners('will-download')
  isolated.on('will-download', (event) => event.preventDefault())
  const page = new BrowserWindow({
    show: false, width: 1200, height: 900,
    webPreferences: { session: isolated, sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  try {
    page.webContents.setAudioMuted(true)
    page.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    // Chuyển hướng hay tải dở vẫn có thể đã có đủ chữ, nên lỗi tải không chặn bước đọc.
    await Promise.race([page.loadURL(url).catch(() => {}), wait(TIMEOUT_MS)])
    await wait(SETTLE_MS)
    const text = String(await Promise.race([
      page.webContents.executeJavaScript('document.body ? document.body.innerText : ""'),
      wait(5000).then(() => '')
    ])).trim()
    if (text.length < 200) throw new Error('Không đọc được trang này. Hãy copy nội dung JD rồi dán vào.')
    return text
  } finally {
    page.destroy()
  }
}
