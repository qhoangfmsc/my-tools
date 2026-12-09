import { describe, expect, it } from 'vitest'
import { dueAlert, NONE } from '../src/tools/system-monitor/shared/alerts'
import { batteryHealth, batteryLevel, bytes, groupProcesses, duration, heatLevel, parseSpeedLimit, percent, rate, visibleDisks } from '../src/tools/system-monitor/shared/format'

describe('system-monitor: formatting', () => {
  it('converts bytes to a readable unit', () => {
    expect(bytes(0)).toBe('0 B')
    expect(bytes(1536)).toBe('1.5 KB')
    expect(bytes(250 * 1024 ** 3)).toBe('250 GB')
    expect(rate(2 * 1024 ** 2)).toBe('2.0 MB/s')
  })
  it('uptime', () => {
    expect(duration(59)).toBe('0 phút')
    expect(duration(3 * 3600 + 120)).toBe('3 giờ 2 phút')
    expect(duration(2 * 86400 + 5 * 3600)).toBe('2 ngày 5 giờ')
  })
  it('percentages never exceed 100 and never divide by 0', () => {
    expect(percent(5, 0)).toBe(0)
    expect(percent(150, 100)).toBe(100)
    expect(percent(1, 3)).toBe(33)
  })
})

describe('system-monitor: warning levels', () => {
  it('battery: charging is fine, low battery gets heavier', () => {
    expect(batteryLevel(5, true)).toBe(0)
    expect(batteryLevel(80, false)).toBe(0)
    expect(batteryLevel(35, false)).toBe(1)
    expect(batteryLevel(15, false)).toBe(2)
    expect(batteryLevel(8, false)).toBe(3)
  })
  it('heat: degrees C if available, otherwise by whether it is throttled', () => {
    expect(heatLevel({ celsius: 60, speedLimit: null })).toBe(0)
    expect(heatLevel({ celsius: 90, speedLimit: 100 })).toBe(2)
    expect(heatLevel({ celsius: null, speedLimit: 100 })).toBe(0)
    expect(heatLevel({ celsius: null, speedLimit: 70 })).toBe(2)
    expect(heatLevel({ celsius: null, speedLimit: 30 })).toBe(3)
    expect(heatLevel({ celsius: null, speedLimit: null })).toBeNull()
  })
  it('reads the CPU_Speed_Limit line of pmset', () => {
    expect(parseSpeedLimit('Note: No thermal warning level has been recorded\nCPU_Speed_Limit \t= 75\n')).toBe(75)
    expect(parseSpeedLimit('Note: No thermal warning level has been recorded\nNote: No performance warning level has been recorded')).toBe(100)
    expect(parseSpeedLimit('không có gì')).toBeNull()
  })
})

describe('system-monitor: disks', () => {
  const d = (mount: string, size = 100) => ({ name: mount, mount, size, used: 10 })
  it('macOS keeps only the real data disk and external disks', () => {
    const list = [d('/'), d('/System/Volumes/Data'), d('/System/Volumes/VM'), d('/Volumes/USB')]
    expect(visibleDisks(list, 'darwin').map((x) => x.mount)).toEqual(['/System/Volumes/Data', '/Volumes/USB'])
  })
  it('Windows keeps every disk with capacity, dropping duplicate or empty ones', () => {
    expect(visibleDisks([d('C:'), d('D:'), d('C:'), d('E:', 0)], 'win32').map((x) => x.mount)).toEqual(['C:', 'D:'])
  })
})

describe('system-monitor: processes and battery', () => {
  it('merges processes of the same name and ranks by cost', () => {
    const list = [
      { name: 'Helper', cpu: 10, memory: 100 }, { name: 'Helper', cpu: 15.55, memory: 300 },
      { name: 'Solo', cpu: 20, memory: 50 }, { name: 'Nhẹ', cpu: 1, memory: 10 }
    ]
    expect(groupProcesses(list, 'cpu', 2)).toEqual([{ name: 'Helper', count: 2, cpu: 25.6, memory: 400 }, { name: 'Solo', count: 1, cpu: 20, memory: 50 }])
    expect(groupProcesses(list, 'memory', 1)[0]?.name).toBe('Helper')
  })
  it('battery wear is clamped to 0–100 and missing numbers are skipped', () => {
    expect(batteryHealth(4500, 5000)).toBe(90)
    expect(batteryHealth(5200, 5000)).toBe(100)
    expect(batteryHealth(0, 5000)).toBeNull()
  })
})

describe('system-monitor: alerts', () => {
  const noon = new Date(2026, 11, 9, 12, 0)
  it('alerts for heat when the machine is throttled, once an hour', () => {
    const first = dueAlert({ speedLimit: 70, diskUsed: 10 }, NONE, noon)
    expect(first?.title).toBe('Máy tính đang nóng')
    expect(dueAlert({ speedLimit: 70, diskUsed: 10 }, first!.sent, new Date(noon.getTime() + 30 * 60_000))).toBeNull()
    expect(dueAlert({ speedLimit: 70, diskUsed: 10 }, first!.sent, new Date(noon.getTime() + 61 * 60_000))).not.toBeNull()
  })
  it('a cool or unknown machine gives no alert', () => {
    expect(dueAlert({ speedLimit: 100, diskUsed: 10 }, NONE, noon)).toBeNull()
    expect(dueAlert({ speedLimit: null, diskUsed: 10 }, NONE, noon)).toBeNull()
  })
  it('alerts for a full disk in the daytime, once a day, silent at night', () => {
    const first = dueAlert({ speedLimit: null, diskUsed: 97 }, NONE, noon)
    expect(first?.title).toBe('Ổ đĩa gần đầy')
    expect(dueAlert({ speedLimit: null, diskUsed: 97 }, first!.sent, new Date(2026, 11, 9, 15, 0))).toBeNull()
    expect(dueAlert({ speedLimit: null, diskUsed: 97 }, first!.sent, new Date(2026, 11, 10, 9, 0))).not.toBeNull()
    expect(dueAlert({ speedLimit: null, diskUsed: 97 }, NONE, new Date(2026, 11, 9, 2, 0))).toBeNull()
  })
})
