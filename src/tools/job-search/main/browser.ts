/**
 * The app's own browsing window for the sites that refuse automated reading. The user drives it (searching, scrolling, signing in,
 * passing any check); the app only reads the page on screen. It never clicks, pages through or loads anything on its own.
 */
import { BrowserWindow, session } from 'electron'
import { SITES, siteOf, type LocationId, type Site, type SiteId } from '../shared/posts'
import type { BrowseEvent } from '../shared/types'
import type { Found } from './found'
import { jobsOnPage } from './page-data'
import { PAGE_SCRIPT } from './page-script'

/** Kept on disk, so a sign-in lasts. */
const PARTITION = 'persist:job-search-browser'
/** Lists fill in while the user scrolls, so the page is read again and again while the window is open. */
const READ_EVERY_MS = 3000
const ISOLATED_WORLD = 999

export function createBrowser({ parent, save, emit }: {
  parent: () => BrowserWindow
  save: (items: (Found & { keyword: string })[]) => Promise<{ added: number; updated: number }>
  emit: (event: BrowseEvent) => void
}) {
  let page: BrowserWindow | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  let keyword = ''
  let reading = false
  let added = 0
  let updated = 0
  /** What was read last, so an unchanged page is not saved again. */
  let last = ''
  /** The screen is told about a sign-in wall once, not on every read. */
  let atLogin = false

  const report = (site: Site, more: Partial<BrowseEvent> = {}) =>
    emit({ site: site.id, added, updated, loginNeeded: false, failed: false, closed: false, ...more })

  async function read() {
    if (!page || page.isDestroyed() || reading) return
    const url = page.webContents.getURL()
    const site = siteOf(url)
    if (!site) return
    if (site.id === 'linkedin' && /^\/(login|authwall|checkpoint|uas|signup)/.test(new URL(url).pathname)) {
      page.setTitle('Đăng nhập LinkedIn, sau đó app tự lấy job')
      if (!atLogin) report(site, { loginNeeded: true })
      atLogin = true
      return
    }
    atLogin = false
    reading = true
    try {
      const raw: unknown = await page.webContents.executeJavaScriptInIsolatedWorld(ISOLATED_WORLD, [{ code: `(${PAGE_SCRIPT})(${JSON.stringify(site.job)})` }])
      const jobs = jobsOnPage(site.id, raw)
      const seen = JSON.stringify(jobs)
      if (seen !== last && jobs.length) {
        const result = await save(jobs.map((job) => ({ ...job, keyword })))
        last = seen
        added += result.added
        updated += result.updated
        if (result.added || result.updated) report(site)
      }
      if (!page.isDestroyed()) page.setTitle(`${site.label}: trang này có ${jobs.length} job · đã thêm ${added} (⌘[ để quay lại)`)
    } catch (error) {
      // Typically the page changed while it was being read; the next round reads the new one.
      console.warn('Could not read the job page', error)
    } finally {
      reading = false
    }
  }

  function create(): BrowserWindow {
    const web = session.fromPartition(PARTITION)
    web.setPermissionRequestHandler((_, __, callback) => callback(false))
    web.removeAllListeners('will-download')
    web.on('will-download', (event) => event.preventDefault())
    const preferences = { session: web, sandbox: true, contextIsolation: true, nodeIntegration: false }
    const window = new BrowserWindow({ width: 1180, height: 860, title: 'Tìm việc', webPreferences: preferences })
    // In overlay mode the app floats above everything, so its browsing window must float too.
    if (parent().isAlwaysOnTop()) window.setAlwaysOnTop(true, 'floating')
    const contents = window.webContents
    window.on('page-title-updated', (event) => event.preventDefault())
    contents.on('will-navigate', (event, url) => {
      if (!/^https?:/i.test(url)) event.preventDefault()
    })
    contents.setWindowOpenHandler(({ url, disposition }) => {
      if (!/^https?:/i.test(url)) return { action: 'deny' }
      // A sign-in popup needs its own window; an ordinary "open in new tab" link stays here.
      if (disposition === 'new-window') return { action: 'allow', overrideBrowserWindowOptions: { webPreferences: preferences } }
      void window.loadURL(url).catch(() => {})
      return { action: 'deny' }
    })
    contents.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown' || !(input.meta || input.control)) return
      if (input.key === '[') contents.navigationHistory.goBack()
      else if (input.key === 'r') contents.reload()
      else return
      event.preventDefault()
    })
    contents.on('did-fail-load', (_, code, __, url, isMainFrame) => {
      // -3 is a load replaced by another one (a redirect), not a failure.
      const site = siteOf(url)
      if (isMainFrame && code !== -3 && site) report(site, { failed: true })
    })
    window.on('closed', () => {
      clearInterval(timer)
      page = null
      emit({ site: siteOf(lastUrl)?.id ?? SITES[0].id, added, updated, loginNeeded: false, failed: false, closed: true })
    })
    contents.on('did-navigate', (_, url) => (lastUrl = url))
    timer = setInterval(() => void read(), READ_EVERY_MS)
    return window
  }

  let lastUrl = ''

  function openUrl(url: string, wanted: string) {
    if (!siteOf(url)) throw new Error('Trang này không mở được trong app, hãy mở link gốc bằng trình duyệt')
    keyword = wanted
    if (!page) {
      added = updated = 0
      last = ''
      atLogin = false
      page = create()
    }
    lastUrl = url
    // A failed load is reported by `did-fail-load`.
    void page.loadURL(url).catch(() => {})
    page.show()
    page.focus()
  }

  return {
    openUrl,
    open(siteId: SiteId, wanted: string, place: LocationId | undefined, signIn: boolean) {
      const site = SITES.find((s) => s.id === siteId)!
      const search = site.search(wanted, place)
      // LinkedIn returns to the search by itself after signing in.
      openUrl(signIn && siteId === 'linkedin' ? `https://www.linkedin.com/login?session_redirect=${encodeURIComponent(search)}` : search, wanted)
    },
    async signedIn(siteId: SiteId) {
      if (siteId !== 'linkedin') return false
      return (await session.fromPartition(PARTITION).cookies.get({ name: 'li_at' })).length > 0
    },
    dispose() {
      clearInterval(timer)
      page?.destroy()
    }
  }
}
