import { call } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { compose } from './info'
import type { ComposeApi } from './shared/api'

const invoke = (name: string, ...args: unknown[]) => call(toolChannel(compose.id, name), ...args)

export const composeBridge: ComposeApi = {
  songs: {
    list: () => invoke('songs:list'),
    create: () => invoke('songs:create'),
    update: (id, patch) => invoke('songs:update', id, patch),
    delete: (id) => invoke('songs:delete', id),
    setYoutube: (id, url) => invoke('songs:setYoutube', id, url),
    pickFile: (id) => invoke('songs:pickFile', id),
    clearMedia: (id) => invoke('songs:clearMedia', id),
    readMedia: (id) => invoke('songs:readMedia', id)
  },
  takes: {
    list: () => invoke('takes:list'),
    add: (songId, label, seconds, wav) => invoke('takes:add', songId, label, seconds, wav),
    rename: (id, label) => invoke('takes:rename', id, label),
    setBest: (id, best) => invoke('takes:setBest', id, best),
    delete: (id) => invoke('takes:delete', id),
    read: (id) => invoke('takes:read', id)
  },
  rhymes: {
    find: (selection) => invoke('rhymes:find', selection)
  },
  mic: {
    allow: () => invoke('mic:allow'),
    recording: (on) => invoke('mic:recording', on)
  }
}
