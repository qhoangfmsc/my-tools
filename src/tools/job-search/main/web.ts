import { BrowserWindow, session } from 'electron'

const TIMEOUT_MS = 25_000
/** Waits a bit longer after loading finishes, for pages that build their content with JavaScript. */
const SETTLE_MS = 2500

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Opens the link in an isolated hidden window (sandbox, private session not saved, no permissions,
 * no file downloads) then takes the text displayed on the page.
 */
export async function readPage(url: string): Promise<string> {
  if (!/^https?:$/.test(new URL(url).protocol)) throw new Error('Chỉ đọc được link http hoặc https, hãy dán lại link')
  const isolated = session.fromPartition('job-search-jd')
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
    // A redirect or half-finished load may already have all the text, so a load error does not block the reading step.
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
