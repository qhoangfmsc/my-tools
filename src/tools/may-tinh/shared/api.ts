import type { Connections, Devices, Machine, Processes, Stats } from './types'

export interface MayTinhApi {
  stats: {
    read(): Promise<Stats>
    processes(): Promise<Processes>
    connections(): Promise<Connections>
    machine(): Promise<Machine>
    devices(): Promise<Devices>
  }
}
