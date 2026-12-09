import { call } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { mayTinh } from './info'
import type { MayTinhApi } from './shared/api'

const invoke = (name: string, ...args: unknown[]) => call(toolChannel(mayTinh.id, name), ...args)

export const mayTinhBridge: MayTinhApi = {
  stats: {
    read: () => invoke('stats:read'),
    processes: () => invoke('stats:processes'),
    connections: () => invoke('stats:connections'),
    machine: () => invoke('stats:machine'),
    devices: () => invoke('stats:devices')
  }
}
