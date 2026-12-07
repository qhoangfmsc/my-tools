import { describe, expect, it } from 'vitest'
import { buildDemo } from '../src/tools/avatar/shared/demo'
import { effective, toStored, type StoredSettings } from '../src/tools/avatar/shared/profile'
import { DEFAULT_SETTINGS, type Rule } from '../src/tools/avatar/shared/types'
import { createMouth, createReaction, limits, meterLevel, meterPosition, threshold } from '../src/tools/avatar/renderer/mouth'

describe('miệng theo giọng nói', () => {
  it('độ nhạy càng cao ngưỡng càng thấp', () => {
    expect(threshold(100)).toBeLessThan(threshold(60))
    expect(threshold(60)).toBeLessThan(threshold(0))
  })
  it('im thì ngậm; nói thì mấp máy, giữ một nhịp rồi ngậm lại', () => {
    const speak = createMouth()
    expect(speak(0.001, 0.02, 0)).toEqual({ talking: false, mouth: 0 })
    const shapes = new Set([0, 95, 190, 285].map((t) => speak(0.03, 0.02, 1000 + t).mouth))
    expect(shapes.size).toBeGreaterThan(1)
    expect(speak(0, 0.02, 1285 + 100).talking).toBe(true)
    expect(speak(0, 0.02, 1285 + 200)).toEqual({ talking: false, mouth: 0 })
  })
  it('nói to thì miệng không khép hẳn giữa chừng', () => {
    const speak = createMouth()
    for (let t = 0; t < 600; t += 50) expect(speak(0.2, 0.02, t).mouth).toBeGreaterThan(0)
  })
})

describe('tự đổi trạng thái theo ngưỡng', () => {
  const rules: Rule[] = [
    { id: 'high', at: 80, face: 'angry', effect: 'shake' },
    { id: 'low', at: 60, face: 'happy', effect: 'hop' }
  ]
  const { steps } = limits(60, rules)

  it('tiếng bật ngắn không tính; to liền mạch mới đổi, rồi giữ đúng thời gian đã cài', () => {
    const react = createReaction()
    const level = meterLevel(70)
    expect(react(level, steps, 1000, 0)).toBeNull()
    expect(react(0, steps, 1000, 40)).toBeNull()
    react(level, steps, 1000, 100)
    expect(react(level, steps, 1000, 180)?.id).toBe('low')
    expect(react(0, steps, 1000, 1100)?.id).toBe('low')
    expect(react(0, steps, 1000, 1200)).toBeNull()
  })
  it('mốc cao hơn thắng, thứ tự khai báo không quan trọng', () => {
    const react = createReaction()
    react(0.2, steps, 500, 0)
    expect(react(0.2, steps, 500, 80)?.id).toBe('high')
  })
  it('mốc kéo quá thấp vẫn nằm trên ngưỡng bắt đầu nói', () => {
    const odd = limits(0, [{ ...rules[0]!, at: 0 }])
    expect(odd.steps[0]!.limit).toBeGreaterThan(odd.talk)
  })
  it('kịch bản xem thử đi theo các mốc đang cài', () => {
    const captions = buildDemo({ ...DEFAULT_SETTINGS, rules, idleAfter: 10 }).map((s) => s.caption)
    expect(captions.slice(2, 5)).toEqual(['Vượt mốc 1: Vui', 'Vượt mốc 2: Giận', 'Im lặng quá 10 giây: Buồn ngủ'])
  })
  it('đổi qua lại giữa âm lượng và vị trí trên thanh', () => {
    expect(meterPosition(meterLevel(62))).toBeCloseTo(62)
    expect(meterPosition(5)).toBe(100)
  })
})

describe('cài đặt riêng từng nhân vật', () => {
  const old: StoredSettings = { ...DEFAULT_SETTINGS, sensitivity: 33, profiles: {} }
  const save = (stored: StoredSettings, patch: Record<string, unknown>) => ({ ...stored, ...toStored(stored, patch) }) as StoredSettings

  it('chỉnh nhân vật này không đụng nhân vật kia; chưa chỉnh thì lấy cài đặt cũ', () => {
    const edited = save(old, { sensitivity: 80 })
    expect(effective(edited).sensitivity).toBe(80)
    expect(effective(save(edited, { character: 'clove' })).sensitivity).toBe(33)
  })

  it('micro dùng chung cho mọi nhân vật', () => {
    const edited = save(old, { deviceId: 'mic' })
    expect(effective(save(edited, { character: 'clove' })).deviceId).toBe('mic')
    expect(edited.profiles).toEqual({})
  })
})
