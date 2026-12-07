import { describe, expect, it } from 'vitest'
import { FPS, fpsFor, IDLE_MS } from '../src/core/renderer/motion/clock'
import { parseFootprint } from '../src/core/shared/usage'

describe('nhịp chuyển động chung', () => {
  it('đang bấm thì mượt, chỉ ngắm thì chậm bớt, sang app khác chậm nữa', () => {
    expect(fpsFor({ shown: true, focused: true, idle: 0 })).toBe(FPS.active)
    expect(fpsFor({ shown: true, focused: true, idle: IDLE_MS })).toBe(FPS.watching)
    expect(fpsFor({ shown: true, focused: false, idle: 0 })).toBe(FPS.away)
    expect(FPS.active).toBeGreaterThan(FPS.watching)
    expect(FPS.watching).toBeGreaterThan(FPS.away)
  })

  it('ẩn cửa sổ thì dừng hẳn', () => {
    expect(fpsFor({ shown: false, focused: true, idle: 0 })).toBe(0)
  })
})

describe('đo bộ nhớ', () => {
  it('đọc được số của từng tiến trình, đổi hết về MB', () => {
    const output = [
      'Electron [101]: 64-bit    Footprint: 107 MB (16384 bytes per page)',
      'Electron Helper (Renderer) [102]: 64-bit    Footprint: 2048 KB (16384 bytes per page)',
      'Electron Helper [103]: 64-bit    Footprint: 1.5 GB (16384 bytes per page)',
      'Summary Footprint: 349 MB'
    ].join('\n')
    expect([...parseFootprint(output)]).toEqual([[101, 107], [102, 2], [103, 1536]])
  })
})
