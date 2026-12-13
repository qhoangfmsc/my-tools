import { contextBridge } from 'electron'
import { toolBridges } from '../../tools/preload'
import type { CoreApi } from '../shared/api'
import { call, subscribe } from './bridge'

const core: CoreApi = {
  tools: { open: (id) => call('core:tools:open', id), activity: () => call('core:tools:activity') },
  lock: {
    state: () => call('core:lock:state'),
    set: (id, password, options) => call('core:lock:set', id, password, options),
    remove: (id, password) => call('core:lock:remove', id, password),
    unlock: (id, password) => call('core:lock:unlock', id, password),
    touch: (id) => call('core:lock:touch', id),
    leave: (id) => call('core:lock:leave', id),
    lockNow: (id) => call('core:lock:now', id),
    reset: (next) => call('core:lock:reset', next)
  },
  settings: {
    get: () => call('core:settings:get'),
    update: (patch) => call('core:settings:update', patch),
    shortcuts: () => call('core:settings:shortcuts')
  },
  diagnostics: { run: () => call('core:diagnostics:run') },
  claude: { locate: () => call('core:claude:locate'), login: () => call('core:claude:login'), dismiss: () => call('core:claude:dismiss') },
  storage: { size: () => call('core:storage:size'), tools: () => call('core:storage:tools') },
  update: { check: () => call('core:update:check'), install: (rebuild, seen) => call('core:update:install', rebuild, seen) },
  mode: { get: () => call('core:mode:get'), switchTo: (mode) => call('core:mode:switch', mode) },
  system: { usage: () => call('core:system:usage') },
  window: { hide: () => call('core:window:hide'), fit: (size) => call('core:window:fit', size), sidePanel: (open) => call('core:window:side-panel', open) },
  permissions: { openSettings: (pane) => call('core:permissions:open', pane), askMicrophone: () => call('core:permissions:microphone'), testNotification: () => call('core:notifications:test') },
  onEvent: (listener) => subscribe('core:event', listener)
}

contextBridge.exposeInMainWorld('core', core)
for (const [name, api] of Object.entries(toolBridges)) contextBridge.exposeInMainWorld(name, api)
