import { create } from 'zustand'
import type { StorageBreakdown } from '../../../core/shared/types'
import type { Connections, Devices, Machine, Processes, Stats } from '../shared/types'
import { core } from '../../../core/renderer/api'
import { api } from './api'

/** Number of points kept for the small charts (one point per measurement). */
const HISTORY = 40

export type Kind = 'stats' | 'processes' | 'connections' | 'machine' | 'devices' | 'miniapps'
type Series = 'cpu' | 'memory' | 'down' | 'up' | 'read' | 'write'

interface Store {
  stats: Stats | null
  processes: Processes | null
  connections: Connections | null
  machine: Machine | null
  devices: Devices | null
  /** Data of each mini app in Our Globe. */
  miniapps: StorageBreakdown | null
  history: Record<Series, number[]>
  /** Reads one group of figures; on error keeps the old figures, reading again next time. */
  refresh(kind: Kind): Promise<void>
}

const push = (list: number[], value: number) => [...list, value].slice(-HISTORY)

export const useSystemMonitor = create<Store>((set, get) => ({
  stats: null,
  processes: null,
  connections: null,
  machine: null,
  devices: null,
  miniapps: null,
  history: { cpu: [], memory: [], down: [], up: [], read: [], write: [] },
  refresh: async (kind) => {
    try {
      const { history } = get()
      if (kind === 'stats') {
        const stats = await api.stats.read()
        set({
          stats,
          history: {
            ...history,
            cpu: push(history.cpu, stats.cpu.load),
            memory: push(history.memory, stats.memory.total > 0 ? (stats.memory.used / stats.memory.total) * 100 : 0),
            down: push(history.down, stats.network?.down ?? 0),
            up: push(history.up, stats.network?.up ?? 0)
          }
        })
      } else if (kind === 'processes') set({ processes: await api.stats.processes() })
      else if (kind === 'machine') set({ machine: await api.stats.machine() })
      else if (kind === 'devices') set({ devices: await api.stats.devices() })
      else if (kind === 'miniapps') set({ miniapps: await core.storage.tools() })
      else {
        const connections = await api.stats.connections()
        set({ connections, history: { ...history, read: push(history.read, connections.io?.read ?? 0), write: push(history.write, connections.io?.write ?? 0) } })
      }
    } catch {
      // Ignore: the next measurement will try again.
    }
  }
}))
