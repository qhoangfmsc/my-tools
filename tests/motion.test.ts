import { describe, expect, it } from 'vitest'
import { FPS, fpsFor, IDLE_MS, SLOW_FPS, slowFpsFor } from '../src/core/renderer/motion/clock'
import { parseFootprint } from '../src/core/shared/usage'

describe('the shared motion beat', () => {
  it('smooth while interacting, slower when just watching, slower still in another app', () => {
    expect(fpsFor({ shown: true, focused: true, idle: 0 })).toBe(FPS.active)
    expect(fpsFor({ shown: true, focused: true, idle: IDLE_MS })).toBe(FPS.watching)
    expect(fpsFor({ shown: true, focused: false, idle: 0 })).toBe(FPS.away)
    expect(FPS.active).toBeGreaterThan(FPS.watching)
    expect(FPS.watching).toBeGreaterThan(FPS.away)
  })

  it('a user-chosen smoothness is kept while looking, hidden or another app still saves power', () => {
    expect(fpsFor({ shown: true, focused: true, idle: IDLE_MS, rate: 60 })).toBe(60)
    expect(fpsFor({ shown: true, focused: false, idle: 0, rate: 60 })).toBe(FPS.away)
    expect(fpsFor({ shown: false, focused: true, idle: 0, rate: 60 })).toBe(0)
    expect(slowFpsFor(null)).toBe(SLOW_FPS)
    expect(slowFpsFor(15)).toBe(SLOW_FPS)
    expect(slowFpsFor(60)).toBe(30)
  })

  it('hiding the window stops it completely', () => {
    expect(fpsFor({ shown: false, focused: true, idle: 0 })).toBe(0)
  })
})

describe('measuring memory', () => {
  it("reads each process's figure, converting everything to MB", () => {
    const output = [
      'Electron [101]: 64-bit    Footprint: 107 MB (16384 bytes per page)',
      'Electron Helper (Renderer) [102]: 64-bit    Footprint: 2048 KB (16384 bytes per page)',
      'Electron Helper [103]: 64-bit    Footprint: 1.5 GB (16384 bytes per page)',
      'Summary Footprint: 349 MB'
    ].join('\n')
    expect([...parseFootprint(output)]).toEqual([[101, 107], [102, 2], [103, 1536]])
  })
})
