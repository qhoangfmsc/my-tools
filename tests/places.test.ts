import { describe, expect, it } from 'vitest'
import { MAX_PLACE, nextQuestion, pickPlaces } from '../src/core/renderer/places'

describe('vùng đất ở trang chủ', () => {
  it('mỗi app một nơi, không trùng nhau', () => {
    const places = Object.values(pickPlaces(['a', 'b', 'c', 'd', 'e']))
    expect(new Set(places).size).toBe(5)
  })

  it('tên đủ ngắn, và mỗi lần một khác', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) {
      for (const place of Object.values(pickPlaces(['a', 'b', 'c', 'd', 'e']))) {
        expect(place.length).toBeLessThanOrEqual(MAX_PLACE)
        seen.add(place)
      }
    }
    expect(seen.size).toBeGreaterThan(300)
  })

  it('câu hỏi mới luôn khác câu đang hiện', () => {
    const first = nextQuestion('', () => 0)
    expect(nextQuestion(first, () => 0)).not.toBe(first)
  })
})
