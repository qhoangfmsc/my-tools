import { describe, expect, it } from 'vitest'
import { EMPTY, growMs, reduce, remaining, waterCooldown, waterIn, type Garden, type Plant } from '../src/tools/garden/shared/game'
import { EMPTY_SHARE, helpWait, LOG_LIMIT, recordHelp, waitText } from '../src/tools/garden/shared/help'

const MIN = 60_000
const T0 = Date.UTC(2026, 11, 9, 5)
// Cây Common lớn trong 10 phút: nhịp tưới là 2 phút, mỗi lần tưới cộng 1 phút.
const plant = (over: Partial<Plant> = {}): Plant => ({ species: 'cactus', planted: T0, bonus: 0, watered: 0, ...over })
const garden = (p: Plant | null = plant()): Garden => ({ ...EMPTY, started: true, since: T0, plant: p })
const act = (state: Garden, now = T0) => reduce(state, { type: 'assist' }, { now, random: () => 0.5 })
const who = { name: 'Lan', address: '192.168.0.9' }

describe('tưới hộ cho chủ vườn', () => {
  it('cây lớn thêm đúng bằng một lần tưới, không đụng thời gian chờ và thành tựu của chủ vườn', () => {
    const before = garden()
    const after = act(before, T0 + MIN)
    expect(after.plant!.bonus).toBe(growMs('cactus') / 10)
    expect(after.plant!.watered).toBe(0)
    expect(waterIn(after.plant!, T0 + MIN)).toBe(0)
    expect(after.quests).toEqual(before.quests)
    expect(remaining(after.plant!, T0 + MIN)).toBe(remaining(before.plant!, T0 + MIN) - growMs('cactus') / 10)
  })

  it('không tưới hộ được khi chậu trống hay cây đã lớn xong', () => {
    expect(() => act(garden(null))).toThrow('trống')
    expect(() => act(garden(), T0 + growMs('cactus'))).toThrow('lớn xong')
  })
})

describe('thời gian chờ của từng thiết bị', () => {
  const keys = ['d-aaa', 'm-112233445566']

  it('thiết bị chưa tưới lần nào thì tưới được ngay', () => {
    expect(helpWait(EMPTY_SHARE, keys, plant(), 0, T0)).toBe(0)
  })

  it('chờ đúng bằng nhịp tưới của chủ vườn, rồi hết chờ', () => {
    const cooldown = waterCooldown(plant())
    expect(cooldown).toBe(2 * MIN)
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), growMs('cactus') / 10, T0)
    expect(helpWait(state, keys, plant(), 0, T0 + 30_000)).toBe(cooldown - 30_000)
    expect(helpWait(state, keys, plant(), 0, T0 + cooldown)).toBe(0)
  })

  it('kỹ năng tưới nhanh của chủ vườn rút ngắn thời gian chờ của khách luôn', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    expect(helpWait(state, keys, plant(), 50, T0)).toBe(MIN)
  })

  it('các thiết bị khác nhau chờ riêng, không ảnh hưởng nhau', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    expect(helpWait(state, ['d-bbb', 'm-aabbccddeeff'], plant(), 0, T0 + 1000)).toBe(0)
  })

  it('đổi mã trình duyệt nhưng cùng MAC (hoặc cùng IP khi không đọc được MAC) vẫn phải chờ', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    expect(helpWait(state, ['d-moi-tinh', 'm-112233445566'], plant(), 0, T0 + 1000)).toBeGreaterThan(0)
    const byIp = recordHelp(EMPTY_SHARE, ['d-aaa', 'i-192.168.0.9'], who, plant(), 1, T0)
    expect(helpWait(byIp, ['d-moi', 'i-192.168.0.9'], plant(), 0, T0 + 1000)).toBeGreaterThan(0)
  })

  it('thoát vào lại phòng không đặt lại được thời gian chờ (chỉ phụ thuộc thiết bị)', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    // Cùng dấu hiệu dù vào phòng lần thứ mấy.
    expect(helpWait(state, keys, plant(), 0, T0 + 5000)).toBe(2 * MIN - 5000)
  })

  it('chỉnh lùi đồng hồ máy cũng không phải chờ quá một nhịp', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0 + 10 * MIN)
    expect(helpWait(state, keys, plant(), 0, T0)).toBe(2 * MIN)
  })

  it('cây mới (gieo lại) thì ai cũng được tưới lại từ đầu', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    expect(helpWait(state, keys, plant({ planted: T0 + MIN }), 0, T0 + MIN + 1000)).toBe(0)
  })
})

describe('nhật ký', () => {
  it('ghi ai tưới, lúc nào, giúp được bao nhiêu; mới nhất lên đầu', () => {
    let state = recordHelp(EMPTY_SHARE, ['d-a'], who, plant(), MIN, T0)
    state = recordHelp(state, ['d-b'], { name: 'Bình', address: '192.168.0.10' }, plant(), MIN, T0 + MIN)
    expect(state.log.map((l) => [l.name, l.address, l.at, l.gain])).toEqual([['Bình', '192.168.0.10', T0 + MIN, MIN], ['Lan', '192.168.0.9', T0, MIN]])
  })

  it('chỉ giữ số dòng gần nhất và bỏ các dấu hiệu quá cũ', () => {
    let state = recordHelp(EMPTY_SHARE, ['d-cu'], who, plant(), 1, T0)
    for (let i = 0; i < LOG_LIMIT + 5; i++) state = recordHelp(state, [`d-${i}`], who, plant(), 1, T0 + 8 * 24 * 3_600_000 + i)
    expect(state.log).toHaveLength(LOG_LIMIT)
    expect(state.helps['d-cu']).toBeUndefined()
  })
})

describe('lời nhắn chờ', () => {
  it('đọc được bằng tiếng Việt', () => {
    expect([waitText(500), waitText(42_000), waitText(7 * MIN), waitText(65 * MIN), waitText(120 * MIN)]).toEqual(['1 giây', '42 giây', '7 phút', '1 giờ 5 phút', '2 giờ'])
  })
})
