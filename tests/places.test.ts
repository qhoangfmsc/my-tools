import { describe, expect, it } from 'vitest'
import { MAX_PLACE, nextQuestion, pickPlaces } from '../src/core/renderer/places'

describe('lands on the home page', () => {
  it('one place per app, no duplicates', () => {
    const places = Object.values(pickPlaces(['a', 'b', 'c', 'd', 'e']))
    expect(new Set(places).size).toBe(5)
  })

  it('names are short enough, and differ each time', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) {
      for (const place of Object.values(pickPlaces(['a', 'b', 'c', 'd', 'e']))) {
        expect(place.length).toBeLessThanOrEqual(MAX_PLACE)
        seen.add(place)
      }
    }
    expect(seen.size).toBeGreaterThan(300)
  })

  it('a new question always differs from the one showing', () => {
    const first = nextQuestion('', () => 0)
    expect(nextQuestion(first, () => 0)).not.toBe(first)
  })
})
