import { call, subscribe } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { garden } from './info'
import type { GardenApi } from './shared/api'

const invoke = (name: string, ...args: unknown[]) => call(toolChannel(garden.id, name), ...args)

export const gardenBridge: GardenApi = {
  onChange: (listener) => subscribe(toolChannel(garden.id, 'event'), listener),
  options: {
    get: () => invoke('options:get'),
    set: (patch) => invoke('options:set', patch)
  },
  widget: {
    setup: () => invoke('widget:setup')
  },
  state: {
    get: () => invoke('state:get'),
    act: (action) => invoke('state:act', action)
  },
  location: {
    use: () => invoke('location:use')
  },
  share: {
    info: () => invoke('share:info'),
    to: (roomId) => invoke('share:to', roomId),
    stop: (shareId) => invoke('share:stop', shareId)
  },
  weather: {
    get: (fresh) => invoke('weather:get', fresh)
  }
}
