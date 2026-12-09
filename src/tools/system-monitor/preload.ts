import { toolInvoke } from '../../core/preload/bridge'
import { systemMonitor } from './info'
import type { SystemMonitorApi } from './shared/api'

const invoke = toolInvoke(systemMonitor.id)

export const systemMonitorBridge: SystemMonitorApi = {
  stats: {
    read: () => invoke('stats:read'),
    processes: () => invoke('stats:processes'),
    connections: () => invoke('stats:connections'),
    machine: () => invoke('stats:machine'),
    devices: () => invoke('stats:devices')
  }
}
