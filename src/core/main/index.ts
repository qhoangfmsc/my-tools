import { app, dialog, Menu, shell, Tray } from 'electron'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { z } from 'zod'
import { mainTools } from '../../tools/main'
import { PERMISSION_PANES, PERMISSION_URLS } from '../shared/permissions'
import { toolChannel } from '../shared/tool'
import { SIDE_PANEL_WIDTH, type CoreEvent } from '../shared/types'
import { disconnect, ensureDatabase } from './database/client'
import { adoptFormerData } from './database/former-data'
import { coreDiagnostics } from './diagnostics'
import { loadEnv } from './env'
import { createIpc } from './ipc'
import { createLock } from './lock'
import { createLan } from './lan'
import { createDesktopNotifier } from './notify'
import { askMicrophone } from './permissions'
import { createCoreSettings } from './settings'
import { ShortcutManager } from './shortcuts'
import { storageSize, toolStorage } from './storage'
import { ToolHost } from './tools/host'
import { createBrief } from './tools/brief'
import { createSoundLibrary } from './tools/sounds'
import type { BackgroundContext } from './tools/types'
import { createClaudeSetup } from './ai/claude-setup'
import { recovery } from './ai/recovery'
import { modeStatus, switchMode } from './update/mode'
import { Updater } from './update/updater'
import { readUsage } from './usage'
import { EdgeTab } from './windows/edge-tab'
import { applyDockIcon, trayIcon } from './windows/icons'
import { hardenApp } from './security/harden'
import { configurePermissions, MainWindow } from './windows/main-window'
import { showSplash } from './windows/splash'

const APP_TITLE = 'Our World'
/** The splash screen shows for this long, then the closing sequence dives into the earth and opens the app. */
const SPLASH_MS = 4000

// The internal name decides the data folder: it does not follow the display name, and changing it needs adoptFormerData.
app.setName('my-apps')
if (process.env.APP_USER_DATA) app.setPath('userData', process.env.APP_USER_DATA)
// Before the single-instance lock, which already writes into the data folder.
const blocked = process.env.APP_USER_DATA
  ? null
  : adoptFormerData(app.getPath('appData'), join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'projects'))

// A failure that slipped out of a background job (a Claude process, a socket) is logged; it must not pop up a crash dialog or stop the app.
process.on('uncaughtException', (error) => console.error('Uncaught exception', error))
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection', reason))

if (!hardenApp()) app.exit(1)
else if (blocked) void askToRetry(blocked)
else if (!app.requestSingleInstanceLock()) app.quit()
else void run()

async function askToRetry(problem: string) {
  await app.whenReady()
  const { response } = await dialog.showMessageBox({ type: 'warning', message: 'Chưa mở được dữ liệu của bạn', detail: problem, buttons: ['Thử lại', 'Thoát'] })
  if (response === 0) app.relaunch()
  app.quit()
}

async function run() {
  await app.whenReady()
  // The splash shows immediately, even before the database opens, so the user sees the app running.
  const splash = showSplash(SPLASH_MS)
  loadEnv()
  if (!(await ensureDatabase())) {
    splash.close()
    return app.quit()
  }

  const settings = createCoreSettings()
  await settings.load()

  // These two variables are used by functions above before they are created below, so declare first and assign once.
  // eslint-disable-next-line prefer-const
  let main: MainWindow
  // eslint-disable-next-line prefer-const
  let edgeTab: EdgeTab | undefined
  let quitting = false

  const send = (channel: string, payload: unknown) => {
    if (main && !main.window.isDestroyed()) main.window.webContents.send(channel, payload)
  }
  const emit = (event: CoreEvent) => send('core:event', event)

  const desktop = createDesktopNotifier(emit)
  /** A tool's notifications: an in-app card always, plus a device notification when Our World is not in front and they are turned on. */
  const notifier = (toolId: string): BackgroundContext['notify'] => (message, options = {}) => {
    const chime = options.chime ?? false
    // What is locked keeps its content to itself, in the app and on the machine.
    if (lock.isLocked(toolId)) message = { title: mainTools.find((tool) => tool.info.id === toolId)?.info.name ?? 'Our World', body: 'Có thông báo mới. Mở khoá để xem.' }
    // Not in front and device notifications are on: also show it over other apps (that one rings instead of the app).
    const onDevice = settings.current.deviceNotices && !(main.window.isVisible() && main.window.isFocused())
    emit({ type: 'notice', toolId, ...message, tag: options.tag, detail: options.detail, chime: chime && !onDevice })
    if (onDevice) void desktop.notify(message, { chime, onClick: () => (main.show(), emit({ type: 'open-tool', toolId, detail: options.detail })) })
  }

  const shortcuts = new ShortcutManager()
  const updater = new Updater((status) => emit({ type: 'update', status }))
  const window = () => main.window

  const lan = createLan()
  // A server failure (port busy, blocked) must not stop the app from opening.
  await lan.init().catch(() => {})

  const ipc = createIpc(window)
  const toolId = z.string().regex(/^[a-z-]{1,40}$/)
  const lock = await createLock(ipc, toolId, (state) => emit({ type: 'lock', state }),
    () => Object.entries(host.activity).filter(([, state]) => state !== 'idle').map(([id]) => id))

  const library = createSoundLibrary(mainTools, (id) => lock.isLocked(id))
  const brief = createBrief(mainTools, (id) => lock.isLocked(id))
  const host: ToolHost = new ToolHost(mainTools, {
    context: (id, channel) => ({
      ipc: createIpc(window, channel),
      window,
      emit: (event) => send(toolChannel(id, 'event'), event),
      // While a tool is locked its shortcut stays silent; work already in progress can still be controlled so it can be stopped.
      setShortcuts: (bindings) => shortcuts.set(id, bindings.map((b) => ({
        ...b,
        run: () => {
          if (!lock.isLocked(id) || (host.activity[id] ?? 'idle') !== 'idle') b.run()
        }
      }))),
      notify: notifier(id),
      assertNotUpdating: () => {
        if (updater.updating) throw new Error('App đang cập nhật, đợi mở lại rồi làm tiếp')
      },
      lan,
      library,
      brief: () => brief()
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
    if (lock.isLocked(id)) throw new Error('App này đang khoá, hãy mở khoá trước')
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
  const claudeSetup = createClaudeSetup(window)
  recovery.attach((need) => emit({ type: 'claude-help', need }))
  ipc.handle('core:claude:locate', [], () => claudeSetup.locate())
  ipc.handle('core:claude:login', [], () => claudeSetup.login())
  ipc.handle('core:claude:dismiss', [], () => claudeSetup.dismiss())
  ipc.handle('core:storage:size', [], () => storageSize())
  ipc.handle('core:storage:tools', [], () => toolStorage(mainTools.map((tool) => tool.info)))
  ipc.handle('core:update:check', [], () => updater.check())
  ipc.handle('core:update:install', [z.boolean().optional(), z.string().max(40).optional()], (rebuild, seen) => {
    if (host.busiest !== 'idle') throw new Error('Có mini app đang chạy, hãy dừng trước khi cập nhật')
    updater.install(rebuild, seen)
  })
  ipc.handle('core:mode:get', [], () => modeStatus())
  ipc.handle('core:mode:switch', [z.enum(['user', 'dev'])], (mode) => {
    if (host.busiest !== 'idle') throw new Error('Có mini app đang chạy, hãy dừng trước khi chuyển chế độ')
    switchMode(mode)
  })
  ipc.handle('core:system:usage', [], () => readUsage())
  ipc.handle('core:window:hide', [], () => main.hide())
  ipc.handle('core:window:side-panel', [z.boolean()], (open) => main.sidePanel(open ? SIDE_PANEL_WIDTH : 0))
  ipc.handle('core:window:fit', [z.object({ width: z.number().int().min(400).max(10000), height: z.number().int().min(400).max(10000) }).nullable()], (size) => main.fit(size))
  ipc.handle('core:permissions:open', [z.enum(PERMISSION_PANES)], (pane) => shell.openExternal(pane === 'notifications' && process.platform === 'win32' ? 'ms-settings:notifications' : PERMISSION_URLS[pane]))
  ipc.handle('core:notifications:test', [], () => desktop.notify({ title: 'Our World', body: 'Thông báo trên máy đang hoạt động 🎉' }, { chime: true, onClick: () => main.show() }))

  ipc.handle('core:permissions:microphone', [], () => askMicrophone())

  configurePermissions()
  const intro = splash.ready.then(() => splash.dive(main.window.getBounds()))
  main = new MainWindow(settings.current.windowMode, () => quitting, intro, () => splash.close())
  // When the app is hidden (in any mode) leave a tab hugging the screen edge; when shown again, put the tab away.
  edgeTab = new EdgeTab(() => main.show())
  main.window.on('hide', () => !quitting && edgeTab?.show(main.window.getBounds()))
  main.window.on('show', () => {
    edgeTab?.hide()
    updater.check()
  })
  // Hiding the whole app (⌘H) does not fire a window hide event, so also watch for losing and gaining focus.
  const reportShown = () => {
    if (quitting) return
    const shown = main.window.isVisible() && !main.window.isMinimized()
    if (!shown) lock.hidden()
    emit({ type: 'window', shown })
  }
  for (const name of ['show', 'hide', 'minimize', 'restore', 'focus', 'blur'] as const) main.window.on(name as 'show', reportShown)
  updater.start()
  applySettings()

  const wake = (id: string) => () => void host.open(id).catch((error: unknown) => console.error(`Could not wake ${id}`, error))
  const background = mainTools.flatMap((tool) => tool.background?.({ lan, notify: notifier(tool.info.id), wake: wake(tool.info.id) }) ?? [])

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
    desktop.dispose()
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
