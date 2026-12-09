import type { Disk, Heat, ProcessRow } from './types'
import { levelFor, type Level } from '../../../core/shared/usage'

/** Thresholds where yellow, orange and red begin for each metric. */
export const THRESHOLDS = {
  cpu: [50, 75, 90],
  memory: [60, 80, 92],
  disk: [75, 88, 95],
  celsius: [70, 85, 95],
  battery: [40, 20, 10]
} as const

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const

export function bytes(value: number): string {
  let size = Math.max(0, value)
  let unit = 0
  while (size >= 1024 && unit < UNITS.length - 1) {
    size /= 1024
    unit++
  }
  return `${size >= 100 || unit === 0 ? Math.round(size) : size.toFixed(1)} ${UNITS[unit]}`
}

export const rate = (value: number) => `${bytes(value)}/s`

export function duration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0) return `${days} ngày ${hours} giờ`
  if (hours > 0) return `${hours} giờ ${minutes % 60} phút`
  return `${minutes} phút`
}

export const percent = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0)

/** The lower the battery the worse; while charging it is always fine. */
export function batteryLevel(value: number, charging: boolean): Level {
  return charging ? 0 : ((THRESHOLDS.battery.filter((limit) => value <= limit).length) as Level)
}

/** Heat level: prefers degrees C, otherwise based on whether the system throttles the CPU. */
export function heatLevel({ celsius, speedLimit }: Heat): Level | null {
  if (celsius !== null) return levelFor(celsius, THRESHOLDS.celsius)
  if (speedLimit === null) return null
  return speedLimit >= 100 ? 0 : speedLimit >= 80 ? 1 : speedLimit >= 50 ? 2 : 3
}

export const HEAT_TEXT = ['Mát', 'Hơi ấm', 'Nóng', 'Rất nóng'] as const

/**
 * Only keep the disks the user cares about. macOS splits one disk into several volumes sharing free space:
 * the real data sits at /System/Volumes/Data, other APFS entries are internal so drop them.
 */
export function visibleDisks(list: Disk[], platform: string): Disk[] {
  const seen = new Set<string>()
  return list.filter((disk) => {
    if (disk.size <= 0) return false
    if (platform === 'darwin' && disk.mount !== '/System/Volumes/Data' && !disk.mount.startsWith('/Volumes/')) return false
    if (seen.has(disk.mount)) return false
    seen.add(disk.mount)
    return true
  })
}

/**
 * Reads `pmset -g therm`. If there is a CPU_Speed_Limit line take that number; on a cool machine macOS only prints
 * "No thermal warning level…", treated as 100 (not throttled). Returns null if nothing is recognised.
 */
export function parseSpeedLimit(output: string): number | null {
  const found = /CPU_Speed_Limit\s*=\s*(\d+)/.exec(output)
  if (found) return Number(found[1])
  return /No (thermal|performance) warning level/.test(output) ? 100 : null
}

/** Merges processes of the same name then takes the first `limit` rows by `by`. */
export function groupProcesses(list: { name: string; cpu: number; memory: number }[], by: 'cpu' | 'memory', limit: number): ProcessRow[] {
  const groups = new Map<string, ProcessRow>()
  for (const { name, cpu, memory } of list) {
    const row = groups.get(name) ?? { name, count: 0, cpu: 0, memory: 0 }
    row.count++
    row.cpu += cpu
    row.memory += memory
    groups.set(name, row)
  }
  return [...groups.values()].sort((a, b) => b[by] - a[by]).slice(0, limit).map((r) => ({ ...r, cpu: Math.round(r.cpu * 10) / 10 }))
}

/** Battery health: current maximum capacity compared with when new, clamped to 0–100. */
export function batteryHealth(max: number, designed: number): number | null {
  return max > 0 && designed > 0 ? Math.min(100, Math.round((max / designed) * 100)) : null
}

/** Wi-Fi strength by % quality. */
export const wifiText = (quality: number) => (quality >= 70 ? 'Mạnh' : quality >= 40 ? 'Vừa' : 'Yếu')
