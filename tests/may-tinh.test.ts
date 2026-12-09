import { describe, expect, it } from 'vitest'
import { dueAlert, NONE } from '../src/tools/may-tinh/shared/alerts'
import { batteryHealth, batteryLevel, bytes, groupProcesses, duration, heatLevel, parseSpeedLimit, percent, rate, visibleDisks } from '../src/tools/may-tinh/shared/format'

describe('may-tinh: định dạng', () => {
  it('đổi byte sang đơn vị dễ đọc', () => {
    expect(bytes(0)).toBe('0 B')
    expect(bytes(1536)).toBe('1.5 KB')
    expect(bytes(250 * 1024 ** 3)).toBe('250 GB')
    expect(rate(2 * 1024 ** 2)).toBe('2.0 MB/s')
  })
  it('thời gian bật máy', () => {
    expect(duration(59)).toBe('0 phút')
    expect(duration(3 * 3600 + 120)).toBe('3 giờ 2 phút')
    expect(duration(2 * 86400 + 5 * 3600)).toBe('2 ngày 5 giờ')
  })
  it('phần trăm không vượt 100 và không chia cho 0', () => {
    expect(percent(5, 0)).toBe(0)
    expect(percent(150, 100)).toBe(100)
    expect(percent(1, 3)).toBe(33)
  })
})

describe('may-tinh: mức cảnh báo', () => {
  it('pin: sạc thì ổn, ít pin thì nặng dần', () => {
    expect(batteryLevel(5, true)).toBe(0)
    expect(batteryLevel(80, false)).toBe(0)
    expect(batteryLevel(35, false)).toBe(1)
    expect(batteryLevel(15, false)).toBe(2)
    expect(batteryLevel(8, false)).toBe(3)
  })
  it('nóng: có độ C thì theo độ C, không có thì theo việc bị hạ tốc độ', () => {
    expect(heatLevel({ celsius: 60, speedLimit: null })).toBe(0)
    expect(heatLevel({ celsius: 90, speedLimit: 100 })).toBe(2)
    expect(heatLevel({ celsius: null, speedLimit: 100 })).toBe(0)
    expect(heatLevel({ celsius: null, speedLimit: 70 })).toBe(2)
    expect(heatLevel({ celsius: null, speedLimit: 30 })).toBe(3)
    expect(heatLevel({ celsius: null, speedLimit: null })).toBeNull()
  })
  it('đọc dòng CPU_Speed_Limit của pmset', () => {
    expect(parseSpeedLimit('Note: No thermal warning level has been recorded\nCPU_Speed_Limit \t= 75\n')).toBe(75)
    expect(parseSpeedLimit('Note: No thermal warning level has been recorded\nNote: No performance warning level has been recorded')).toBe(100)
    expect(parseSpeedLimit('không có gì')).toBeNull()
  })
})

describe('may-tinh: ổ đĩa', () => {
  const d = (mount: string, size = 100) => ({ name: mount, mount, size, used: 10 })
  it('macOS chỉ giữ ổ dữ liệu thật và ổ gắn ngoài', () => {
    const list = [d('/'), d('/System/Volumes/Data'), d('/System/Volumes/VM'), d('/Volumes/USB')]
    expect(visibleDisks(list, 'darwin').map((x) => x.mount)).toEqual(['/System/Volumes/Data', '/Volumes/USB'])
  })
  it('Windows giữ hết ổ có dung lượng, bỏ ổ trùng hoặc rỗng', () => {
    expect(visibleDisks([d('C:'), d('D:'), d('C:'), d('E:', 0)], 'win32').map((x) => x.mount)).toEqual(['C:', 'D:'])
  })
})

describe('may-tinh: tiến trình và pin', () => {
  it('gộp tiến trình cùng tên và xếp theo mức tốn', () => {
    const list = [
      { name: 'Helper', cpu: 10, memory: 100 }, { name: 'Helper', cpu: 15.55, memory: 300 },
      { name: 'Solo', cpu: 20, memory: 50 }, { name: 'Nhẹ', cpu: 1, memory: 10 }
    ]
    expect(groupProcesses(list, 'cpu', 2)).toEqual([{ name: 'Helper', count: 2, cpu: 25.6, memory: 400 }, { name: 'Solo', count: 1, cpu: 20, memory: 50 }])
    expect(groupProcesses(list, 'memory', 1)[0]?.name).toBe('Helper')
  })
  it('độ chai pin giới hạn 0–100 và bỏ qua số thiếu', () => {
    expect(batteryHealth(4500, 5000)).toBe(90)
    expect(batteryHealth(5200, 5000)).toBe(100)
    expect(batteryHealth(0, 5000)).toBeNull()
  })
})

describe('may-tinh: cảnh báo', () => {
  const noon = new Date(2026, 11, 9, 12, 0)
  it('báo nóng khi máy bị hạ tốc độ, mỗi giờ một lần', () => {
    const first = dueAlert({ speedLimit: 70, diskUsed: 10 }, NONE, noon)
    expect(first?.title).toBe('Máy tính đang nóng')
    expect(dueAlert({ speedLimit: 70, diskUsed: 10 }, first!.sent, new Date(noon.getTime() + 30 * 60_000))).toBeNull()
    expect(dueAlert({ speedLimit: 70, diskUsed: 10 }, first!.sent, new Date(noon.getTime() + 61 * 60_000))).not.toBeNull()
  })
  it('máy mát hoặc không biết thì không báo', () => {
    expect(dueAlert({ speedLimit: 100, diskUsed: 10 }, NONE, noon)).toBeNull()
    expect(dueAlert({ speedLimit: null, diskUsed: 10 }, NONE, noon)).toBeNull()
  })
  it('báo đầy ổ ban ngày, mỗi ngày một lần, ban đêm im', () => {
    const first = dueAlert({ speedLimit: null, diskUsed: 97 }, NONE, noon)
    expect(first?.title).toBe('Ổ đĩa gần đầy')
    expect(dueAlert({ speedLimit: null, diskUsed: 97 }, first!.sent, new Date(2026, 11, 9, 15, 0))).toBeNull()
    expect(dueAlert({ speedLimit: null, diskUsed: 97 }, first!.sent, new Date(2026, 11, 10, 9, 0))).not.toBeNull()
    expect(dueAlert({ speedLimit: null, diskUsed: 97 }, NONE, new Date(2026, 11, 9, 2, 0))).toBeNull()
  })
})
