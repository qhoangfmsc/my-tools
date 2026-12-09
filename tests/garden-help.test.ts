import { describe, expect, it } from 'vitest'
import { EMPTY, growMs, reduce, remaining, waterCooldown, waterIn, type Garden, type Plant } from '../src/tools/garden/shared/game'
import { EMPTY_SHARE, helpWait, LOG_LIMIT, recordHelp, waitText } from '../src/tools/garden/shared/help'

const MIN = 60_000
const T0 = Date.UTC(2026, 11, 9, 5)
// A Common plant grows in 10 minutes: the watering interval is 2 minutes, each watering adds 1 minute.
const plant = (over: Partial<Plant> = {}): Plant => ({ species: 'cactus', planted: T0, bonus: 0, watered: 0, ...over })
const garden = (p: Plant | null = plant()): Garden => ({ ...EMPTY, started: true, since: T0, plant: p })
const act = (state: Garden, now = T0) => reduce(state, { type: 'assist' }, { now, random: () => 0.5 })
const who = { name: 'Lan', address: '192.168.0.9' }

describe('helper watering for the garden owner', () => {
  it("the plant grows exactly one watering's worth, leaving the owner's cooldown and achievements untouched", () => {
    const before = garden()
    const after = act(before, T0 + MIN)
    expect(after.plant!.bonus).toBe(growMs('cactus') / 10)
    expect(after.plant!.watered).toBe(0)
    expect(waterIn(after.plant!, T0 + MIN)).toBe(0)
    expect(after.quests).toEqual(before.quests)
    expect(remaining(after.plant!, T0 + MIN)).toBe(remaining(before.plant!, T0 + MIN) - growMs('cactus') / 10)
  })

  it('cannot help water when the pot is empty or the plant is fully grown', () => {
    expect(() => act(garden(null))).toThrow('trống')
    expect(() => act(garden(), T0 + growMs('cactus'))).toThrow('lớn xong')
  })
})

describe('per-device cooldown', () => {
  const keys = ['d-aaa', 'm-112233445566']

  it('a device that never watered can water at once', () => {
    expect(helpWait(EMPTY_SHARE, keys, plant(), 0, T0)).toBe(0)
  })

  it("waits exactly the owner's watering interval, then the wait ends", () => {
    const cooldown = waterCooldown(plant())
    expect(cooldown).toBe(2 * MIN)
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), growMs('cactus') / 10, T0)
    expect(helpWait(state, keys, plant(), 0, T0 + 30_000)).toBe(cooldown - 30_000)
    expect(helpWait(state, keys, plant(), 0, T0 + cooldown)).toBe(0)
  })

  it("the owner's fast-watering skill shortens the guest's wait too", () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    expect(helpWait(state, keys, plant(), 50, T0)).toBe(MIN)
  })

  it('different devices wait separately without affecting each other', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    expect(helpWait(state, ['d-bbb', 'm-aabbccddeeff'], plant(), 0, T0 + 1000)).toBe(0)
  })

  it('a changed browser id with the same MAC (or the same IP when MAC is unreadable) still has to wait', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    expect(helpWait(state, ['d-moi-tinh', 'm-112233445566'], plant(), 0, T0 + 1000)).toBeGreaterThan(0)
    const byIp = recordHelp(EMPTY_SHARE, ['d-aaa', 'i-192.168.0.9'], who, plant(), 1, T0)
    expect(helpWait(byIp, ['d-moi', 'i-192.168.0.9'], plant(), 0, T0 + 1000)).toBeGreaterThan(0)
  })

  it('leaving and rejoining the room does not reset the cooldown (depends only on the device)', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    // The same sign however many times the room is joined.
    expect(helpWait(state, keys, plant(), 0, T0 + 5000)).toBe(2 * MIN - 5000)
  })

  it('setting the machine clock back never waits more than one interval', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0 + 10 * MIN)
    expect(helpWait(state, keys, plant(), 0, T0)).toBe(2 * MIN)
  })

  it('a new plant (re-sown) lets everyone water again from the start', () => {
    const state = recordHelp(EMPTY_SHARE, keys, who, plant(), 1, T0)
    expect(helpWait(state, keys, plant({ planted: T0 + MIN }), 0, T0 + MIN + 1000)).toBe(0)
  })
})

describe('log', () => {
  it('records who watered, when, how much it helped; newest first', () => {
    let state = recordHelp(EMPTY_SHARE, ['d-a'], who, plant(), MIN, T0)
    state = recordHelp(state, ['d-b'], { name: 'Bình', address: '192.168.0.10' }, plant(), MIN, T0 + MIN)
    expect(state.log.map((l) => [l.name, l.address, l.at, l.gain])).toEqual([['Bình', '192.168.0.10', T0 + MIN, MIN], ['Lan', '192.168.0.9', T0, MIN]])
  })

  it('keeps only the latest lines and drops signs that are too old', () => {
    let state = recordHelp(EMPTY_SHARE, ['d-cu'], who, plant(), 1, T0)
    for (let i = 0; i < LOG_LIMIT + 5; i++) state = recordHelp(state, [`d-${i}`], who, plant(), 1, T0 + 8 * 24 * 3_600_000 + i)
    expect(state.log).toHaveLength(LOG_LIMIT)
    expect(state.helps['d-cu']).toBeUndefined()
  })
})

describe('waiting message', () => {
  it('readable in Vietnamese', () => {
    expect([waitText(500), waitText(42_000), waitText(7 * MIN), waitText(65 * MIN), waitText(120 * MIN)]).toEqual(['1 giây', '42 giây', '7 phút', '1 giờ 5 phút', '2 giờ'])
  })
})
