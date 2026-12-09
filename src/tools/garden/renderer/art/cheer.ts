/** A sparkle burst right after caring for the plant: drops and stars shoot out from the base then fall gently. Runs once. */
import { between, dotSprite, rand, stamp, starSprite, times, type Painter } from '../../../../core/renderer/motion/canvas'

export const CHEER_MS = 1300
export type Care = 'water' | 'feed'

const COLORS: Record<Care, readonly string[]> = {
  water: ['#6cc4ff', '#b8e4ff', '#3f9fe8'],
  feed: ['#8ddc5a', '#ffd93d', '#c9f08a']
}

/** `start`: start time, same scale as `performance.now() / 1000`; `y`: height of the canopy. */
export function cheer(care: Care, start: number, y: number): Painter {
  const colors = COLORS[care]
  const bits = times(30, (i) => ({
    angle: rand(i, 121) * Math.PI * 2, reach: between(i, 122, 34, 88), size: between(i, 123, 8, 18),
    late: rand(i, 124) * 0.18, color: colors[i % colors.length]!, star: i % 2 === 0
  }))
  return (g, t) => {
    const age = t - start
    if (age < 0 || age > CHEER_MS / 1000) return
    const ring = Math.min(1, age / 0.7)
    g.globalAlpha = 0.8 * (1 - ring)
    g.strokeStyle = colors[0]!
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(100, y, 20 + 70 * ring, 18 + 62 * ring, 0, 0, Math.PI * 2)
    g.stroke()
    g.globalAlpha = 1
    for (const bit of bits) {
      const p = (age - bit.late) / 1.05
      if (p < 0 || p > 1) continue
      const out = 1 - (1 - p) ** 3
      stamp(g, bit.star ? starSprite(bit.color) : dotSprite(bit.color), 100 + Math.cos(bit.angle) * bit.reach * out,
        y + Math.sin(bit.angle) * bit.reach * out * 0.8 + 26 * p * p, bit.size * (1 - 0.5 * p), bit.size * (1 - 0.5 * p), 1 - p * p, p * 2)
    }
  }
}
