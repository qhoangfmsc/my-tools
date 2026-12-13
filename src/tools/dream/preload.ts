import { subscribe, toolInvoke } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { dream } from './info'
import type { DreamApi } from './shared/api'

const invoke = toolInvoke(dream.id)

export const dreamBridge: DreamApi = {
  dreams: {
    list: () => invoke('dreams:list'),
    create: () => invoke('dreams:create'),
    rename: (id, title) => invoke('dreams:rename', id, title),
    pin: (id, pinned) => invoke('dreams:pin', id, pinned),
    cover: (id, data) => invoke('dreams:cover', id, data),
    note: (id, note) => invoke('dreams:note', id, note),
    plot: (id, plot) => invoke('dreams:plot', id, plot),
    mode: (id, mode) => invoke('dreams:mode', id, mode),
    split: (id) => invoke('dreams:split', id),
    invent: (id) => invoke('dreams:invent', id),
    delete: (id) => invoke('dreams:delete', id)
  },
  parts: {
    add: (dreamId) => invoke('parts:add', dreamId),
    setText: (dreamId, partId, text) => invoke('parts:setText', dreamId, partId, text),
    remove: (dreamId, partId) => invoke('parts:remove', dreamId, partId),
    setWho: (dreamId, partId, who) => invoke('parts:setWho', dreamId, partId, who),
    draw: (dreamId, partId, fix, frames) => invoke('parts:draw', dreamId, partId, fix, frames),
    cancel: () => invoke('parts:cancel')
  },
  portrait: (image, note) => invoke('characters:portrait', image, note),
  images: {
    add: (dreamId, partId, data) => invoke('images:add', dreamId, partId, data),
    note: (dreamId, partId, imageId, note) => invoke('images:note', dreamId, partId, imageId, note),
    remove: (dreamId, partId, imageId) => invoke('images:remove', dreamId, partId, imageId),
    read: (imageId) => invoke('images:read', imageId)
  },
  settings: {
    get: () => invoke('settings:get'),
    update: (patch) => invoke('settings:update', patch)
  },
  text: {
    panel: (dreamId, partId, page, panel, text) => invoke('text:panel', dreamId, partId, page, panel, text)
  },
  audio: {
    panel: (dreamId, partId, page, panel, audio) => invoke('audio:panel', dreamId, partId, page, panel, audio),
    music: (dreamId, markers) => invoke('audio:music', dreamId, markers)
  },
  paper: (dreamId, markers) => invoke('paper:set', dreamId, markers),
  files: {
    add: (name, bytes, kind) => invoke('files:add', name, bytes, kind),
    remove: (id) => invoke('files:remove', id),
    read: (id) => invoke('files:read', id)
  },
  share: {
    info: (dreamId) => invoke('share:info', dreamId),
    to: (dreamId, roomId) => invoke('share:to', dreamId, roomId)
  },
  usage: () => invoke('usage:get'),
  onProgress: (listener) => subscribe(toolChannel(dream.id, 'event'), listener)
}
