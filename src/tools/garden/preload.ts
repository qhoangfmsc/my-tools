import { call } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { garden } from './info'
import type { GardenApi } from './shared/api'

const invoke = (name: string, ...args: unknown[]) => call(toolChannel(garden.id, name), ...args)

export const gardenBridge: GardenApi = {
  state: {
    get: () => invoke('state:get'),
    act: (action) => invoke('state:act', action)
  },
  location: {
    use: () => invoke('location:use')
  },
  weather: {
    get: (fresh) => invoke('weather:get', fresh)
  }
}
