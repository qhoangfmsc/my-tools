import { app, Menu, Notification, shell, Tray } from 'electron'
import { z } from 'zod'
import { mainTools } from '../../tools/main'
import { PERMISSION_PANES, PERMISSION_URLS } from '../shared/permissions'
import { toolChannel } from '../shared/tool'
import type { CoreEvent } from '../shared/types'
import { disconnect, ensureDatabase } from './database/client'
import { coreDiagnostics } from './diagnostics'
import { loadEnv } from './env'
import { createIpc } from './ipc'
import { createLock } from './lock'
import { createLan } from './lan'
import { askMicrophone } from './permissions'
import { createCoreSettings } from './settings'
import { ShortcutManager } from './shortcuts'
import { storageSize, toolStorage } from './storage'
import { ToolHost } from './tools/host'
import { Updater } from './update/updater'
import { readUsage } from './usage'
import { EdgeTab } from './windows/edge-tab'
import { applyDockIcon, trayIcon } from './windows/icons'
import { configurePermissions, MainWindow } from './windows/main-window'
import { showSplash } from './windows/splash'

const APP_TITLE = 'Our Globe'
/** Màn khởi động hiện chừng này, rồi tới đoạn kết lao vào trái đất và mở app. */
const SPLASH_MS = 4000

// Tên nội bộ quyết định thư mục dữ liệu: giữ nguyên dù tên hiển thị đổi.
app.setName('my-tools')
if (process.env.APP_USER_DATA) app.setPath('userData', process.env.APP_USER_DATA)

if (!app.requestSingleInstanceLock()) app.quit()
else void run()

async function run() {
  await app.whenReady()
  // Màn khởi động hiện ngay, trước cả việc mở cơ sở dữ liệu, để người dùng thấy app đang chạy.
  const splash = showSplash(SPLASH_MS)
  loadEnv()
  if (!(await ensureDatabase())) {
    splash.close()
    return app.quit()
  }

  const settings = createCoreSettings()
  await settings.load()

  let main: MainWindow
  let edgeTab: EdgeTab | undefined
  let quitting = false

  const send = (channel: string, payload: unknown) => {
    if (main && !main.window.isDestroyed()) main.window.webContents.send(channel, payload)
  }
  const emit = (event: CoreEvent) => send('core:event', event)

  const shortcuts = new ShortcutManager()
  const updater = new Updater((status) => emit({ type: 'update', status }))
  const window = () => main.window

  const lan = createLan()
  // Máy chủ lỗi (cổng bận, bị chặn) không được làm app không mở được.
  await lan.init().catch(() => {})

  const ipc = createIpc(window)
  const toolId = z.string().regex(/^[a-z-]{1,40}$/)
  const lock = await createLock(ipc, toolId, (state) => emit({ type: 'lock', state }))

  const host: ToolHost = new ToolHost(mainTools, {
    context: (id, channel) => ({
      ipc: createIpc(window, channel),
      window,
      emit: (event) => send(toolChannel(id, 'event'), event),
      // Tool đang khoá thì phím tắt im lặng; việc đang chạy dở vẫn điều khiển được để còn dừng.
      setShortcuts: (bindings) => shortcuts.set(id, bindings.map((b) => ({
        ...b,
        run: () => {
          if (!lock.isLocked(id) || (host.activity[id] ?? 'idle') !== 'idle') b.run()
        }
      }))),
      assertNotUpdating: () => {
        if (updater.updating) throw new Error('App đang cập nhật, đợi mở lại rồi làm tiếp')
      },
      lan
    }),
    onActivity: (toolId, state) => {
      edgeTab?.setActivity(host.busiest)
      emit({ type: 'activity', toolId, state })
    }
  })

  const applySettings = () => {
    shortcuts.set('core', [{ action: 'toggle', accelerator: settings.current.shortcutToggle, run: () => main.toggle() }])
    main.setMode(settings.current.windowMode)
  }

  ipc.handle('core:tools:open', [toolId], (id) => {
    if (lock.isLocked(id)) throw new Error('App này đang khoá')
    return host.open(id)
  })
  ipc.handle('core:tools:activity', [], () => host.activity)
  ipc.handle('core:settings:get', [], () => settings.current)
  ipc.handle('core:settings:update', [z.record(z.string(), z.unknown())], async (patch) => {
    const next = await settings.update(patch)
    applySettings()
    return next
  })
  ipc.handle('core:settings:shortcuts', [], () => shortcuts.status)
  ipc.handle('core:diagnostics:run', [], () => coreDiagnostics())
  ipc.handle('core:storage:size', [], () => storageSize())
  ipc.handle('core:storage:tools', [], () => toolStorage(mainTools.map((tool) => tool.info)))
  ipc.handle('core:update:check', [], () => updater.check())
  ipc.handle('core:update:install', [z.boolean().optional()], (rebuild) => {
    if (host.busiest !== 'idle') throw new Error('Có mini app đang chạy, hãy dừng trước khi cập nhật')
    updater.install(rebuild)
  })
  ipc.handle('core:system:usage', [], () => readUsage())
  ipc.handle('core:window:hide', [], () => main.hide())
  ipc.handle('core:window:fit', [z.object({ width: z.number().int().min(400).max(10000), height: z.number().int().min(400).max(10000) }).nullable()], (size) => main.fit(size))
  ipc.handle('core:permissions:open', [z.enum(PERMISSION_PANES)], (pane) => shell.openExternal(PERMISSION_URLS[pane]))

  ipc.handle('core:permissions:microphone', [], () => askMicrophone())

  configurePermissions()
  const intro = splash.ready.then(() => splash.dive(main.window.getBounds()))
  main = new MainWindow(settings.current.windowMode, () => quitting, intro, () => splash.close())
  // Ẩn app (ở chế độ nào cũng vậy) thì để lại tab nép mép màn hình; hiện lại thì cất tab.
  edgeTab = new EdgeTab(() => main.show())
  main.window.on('hide', () => !quitting && edgeTab?.show(main.window.getBounds()))
  main.window.on('hide', () => !quitting && lock.hidden())
  main.window.on('show', () => {
    edgeTab?.hide()
    updater.check()
  })
  // Giấu cả app (⌘H) không phát sự kiện ẩn cửa sổ, nên xem lại cả khi mất hay được chú ý.
  const reportShown = () => !quitting && emit({ type: 'window', shown: main.window.isVisible() && !main.window.isMinimized() })
  for (const name of ['show', 'hide', 'minimize', 'restore', 'focus', 'blur'] as const) main.window.on(name as 'show', reportShown)
  updater.start()
  applySettings()

  // Giữ tham chiếu tới thông báo, nếu không nó bị dọn trước khi kịp bấm.
  const notices = new Set<Notification>()
  const background = mainTools.flatMap((tool) => tool.background?.({
    lan,
    notify: (message) => {
      const notice = new Notification(message)
      notices.add(notice)
      notice.on('click', () => {
        notices.delete(notice)
        main.show()
        emit({ type: 'open-tool', toolId: tool.info.id })
      })
      notice.on('close', () => notices.delete(notice))
      notice.show()
    }
  }) ?? [])

  applyDockIcon()
  const tray = new Tray(trayIcon())
  tray.setToolTip(APP_TITLE)
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Hiện / ẩn app', click: () => main.toggle() },
    { label: 'Thoát', click: () => app.quit() }
  ]))

  app.on('second-instance', () => main.show())
  app.on('activate', () => main.show())
  app.on('before-quit', () => {
    quitting = true
    edgeTab?.dispose()
  })
  app.on('will-quit', () => {
    edgeTab?.dispose()
    shortcuts.dispose()
    updater.dispose()
    background.forEach((b) => b.dispose())
    lan.dispose()
    host.dispose()
    lock.dispose()
    tray.destroy()
    void disconnect()
  })
}
