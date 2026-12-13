import { webUtils } from 'electron'
import { subscribe, toolInvoke } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { assistant } from './info'
import type { AssistantApi } from './shared/api'

const invoke = toolInvoke(assistant.id)

export const assistantBridge: AssistantApi = {
  chats: {
    list: () => invoke('chats:list'),
    create: (focus) => invoke('chats:create', focus),
    rename: (id, title) => invoke('chats:rename', id, title),
    pin: (id, pinned) => invoke('chats:pin', id, pinned),
    setModel: (id, model) => invoke('chats:model', id, model),
    setFocus: (id, focus) => invoke('chats:focus', id, focus),
    remove: (id) => invoke('chats:remove', id),
    remote: (id, on) => invoke('chats:remote', id, on),
    trust: (id) => invoke('chats:trust', id),
    trustFolder: (id) => invoke('chats:trust-folder', id),
    messages: (id) => invoke('chats:messages', id)
  },
  picture: (chatId, file) => invoke('picture', chatId, file),
  retries: {
    list: () => invoke('retry:list'),
    arm: (chatId) => invoke('retry:arm', chatId),
    cancel: (chatId) => invoke('retry:cancel', chatId)
  },
  send: (chatId, draft) => invoke('send', chatId, draft),
  stop: (chatId) => invoke('stop', chatId),
  pending: () => invoke('pending'),
  answer: (permissionId, answer, extra) => invoke('answer', permissionId, answer, extra ?? {}),
  commands: (focus) => invoke('commands', focus),
  settings: {
    get: () => invoke('settings:get'),
    update: (patch) => invoke('settings:update', patch),
    pickFolder: () => invoke('settings:pick-folder'),
    openFolder: () => invoke('settings:open-folder'),
    defaultFolder: () => invoke('settings:default-folder')
  },
  desktop: { installed: () => invoke('desktop:installed'), open: () => invoke('desktop:open') },
  project: () => invoke('project'),
  pathOf: (file) => webUtils.getPathForFile(file),
  onEvent: (listener) => subscribe(toolChannel(assistant.id, 'event'), listener)
}
