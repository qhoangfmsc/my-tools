import type { SystemMonitorApi } from '../shared/api'

declare global {
  interface Window {
    systemMonitor: SystemMonitorApi
  }
}

export const api = window.systemMonitor
