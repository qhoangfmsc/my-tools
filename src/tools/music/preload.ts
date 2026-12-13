import { toolInvoke } from '../../core/preload/bridge'
import { music } from './info'
import type { MusicApi } from './shared/api'

const invoke = toolInvoke(music.id)

export const musicBridge: MusicApi = {
  tracks: {
    list: () => invoke('tracks:list'),
    import: () => invoke('tracks:import'),
    addLink: (url, title) => invoke('tracks:addLink', url, title),
    addFound: (found) => invoke('tracks:addFound', found),
    update: (id, patch) => invoke('tracks:update', id, patch),
    delete: (id) => invoke('tracks:delete', id),
    data: (id) => invoke('tracks:data', id)
  },
  playlists: {
    list: () => invoke('playlists:list'),
    create: (name) => invoke('playlists:create', name),
    rename: (id, name) => invoke('playlists:rename', id, name),
    delete: (id) => invoke('playlists:delete', id),
    add: (id, trackId) => invoke('playlists:add', id, trackId),
    remove: (id, trackId) => invoke('playlists:remove', id, trackId)
  },
  search: (query) => invoke('search', query),
  prefs: {
    get: () => invoke('prefs:get'),
    update: (patch) => invoke('prefs:update', patch)
  }
}
