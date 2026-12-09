/** Each pot's own effect from Rare upward, the rarer the more splendid. */
import { between, clear, cycle, dotSprite, glowSprite, rand, sprite, stamp, times, track, type Painter } from '../../../../core/renderer/motion/canvas'
import { comet, floor, halo, motes, orbit, pulse, rays, twinkles, type Effect } from './fx'

const LEAF = 'M-10 0C-5-8 5-8 10 0 5 8-5 8-10 0Z'
const FLAME = 'M0 20C-11 18-13 6-7-2-6 4-3 4-3 2-8-8 0-14 2-22 4-12 13-6 11 6 10 15 6 19 0 20Z'
/** The pot body, so the glossy streak lies only on the pot. */
const BODY = 'M54 160H146L134 212L122 220H78L66 212Z'

const leafSprite = (color: string) =>
  sprite(`leaf ${color}`, 48, 48, (g) => {
    g.setTransform(2, 0, 0, 2, 24, 24)
    g.fillStyle = color
    g.fill(new Path2D(LEAF))
  })

/** Leaves gently spinning, falling around the pot. */
function leaves(): Painter {
  const items = times(6, (i) => ({
    x: 100 + (i % 2 ? 1 : -1) * between(i, 2, 48, 80), y: between(i, 3, 135, 165), size: between(i, 4, 11, 16) * 1.2,
    seconds: between(i, 5, 4, 6.5), offset: rand(i, 9), sway: between(i, 6, -14, 14), color: i % 3 ? '#6cc25a' : '#9ed861'
  }))
  return (g, t) => {
    for (const leaf of items) {
      const p = cycle(t, leaf.seconds, leaf.offset)
      stamp(g, leafSprite(leaf.color), leaf.x + track(p, [[0, 0], [0.5, leaf.sway], [1, -0.4 * leaf.sway]]), leaf.y + p * 52,
        leaf.size, leaf.size, track(p, [[0, 0], [0.2, 1], [0.85, 1], [1, 0]]), track(p, [[0, -0.5], [0.5, 0.6], [1, -0.35]]))
    }
  }
}

function fireflies(): Painter {
  const items = times(8, (i) => ({
    x: 100 + (i % 2 ? 1 : -1) * between(i, 2, 40, 82), y: between(i, 3, 132, 206), size: between(i, 4, 9, 14) * 1.4,
    seconds: between(i, 5, 4, 7), offset: rand(i, 9), ax: between(i, 6, -18, 18), ay: between(i, 7, -22, 6), bx: between(i, 8, -18, 18), by: between(i, 10, -6, 20)
  }))
  return (g, t) => {
    for (const fly of items) {
      const p = cycle(t, fly.seconds, fly.offset)
      stamp(g, dotSprite('#e8f55c'), fly.x + track(p, [[0, 0], [0.3, fly.ax], [0.7, fly.bx], [1, 0]]), fly.y + track(p, [[0, 0], [0.3, fly.ay], [0.7, fly.by], [1, 0]]),
        fly.size, fly.size, track(p, [[0, 0.2], [0.3, 1], [0.55, 0.45], [0.7, 1], [1, 0.2]]))
    }
  }
}

const flameSprite = () =>
  sprite('flame', 78, 126, (g) => {
    const layer = (color: string, alpha: number, lift: number, sx: number, sy: number) => {
      g.setTransform(3, 0, 0, 3, 39, 66)
      g.translate(0, lift)
      g.scale(sx, sy)
      g.globalAlpha = alpha
      g.fillStyle = color
      g.fill(new Path2D(FLAME))
    }
    layer('#ff4a1c', 0.8, 0, 1, 1)
    layer('#ff9a1f', 1, 5, 0.7, 0.74)
    layer('#ffe36e', 1, 10, 0.4, 0.48)
  })

function flames(): Painter {
  const items = times(20, (i) => {
    const reach = between(i, 31, 28, 80)
    // Fire near the pot is taller than fire at the rim.
    return { x: 100 + (i % 2 ? 1 : -1) * reach, height: between(i, 32, 54, 78) * (1.45 - reach / 80), seconds: between(i, 33, 0.7, 1.3), offset: rand(i, 9) }
  })
  return (g, t) => {
    for (const flame of items) {
      const p = cycle(t, flame.seconds, flame.offset)
      g.save()
      g.translate(flame.x, 220)
      g.rotate(track(p, [[0, -0.07], [0.3, 0.05], [0.65, -0.02], [1, -0.07]]))
      g.scale(track(p, [[0, 1], [0.3, 0.88], [0.65, 1.08], [1, 1]]), track(p, [[0, 0.82], [0.3, 1.14], [0.65, 0.94], [1, 0.82]]))
      g.globalAlpha = track(p, [[0, 0.85], [0.3, 1], [1, 0.85]])
      g.drawImage(flameSprite(), -flame.height * 0.31, -flame.height, flame.height * 0.62, flame.height)
      g.restore()
    }
  }
}

/** A glossy streak sweeping across the pot body. */
const shimmer: Painter = (g, t) => {
  const p = cycle(t, 3.6)
  if (p > 0.45) return
  g.clip(new Path2D(BODY))
  g.translate(26 + 160 * track(p / 0.45, [[0, 0], [1, 1]]), 190)
  g.rotate(0.31)
  const fill = g.createLinearGradient(-13, 0, 13, 0)
  fill.addColorStop(0, 'rgba(255,255,255,0)')
  fill.addColorStop(0.5, 'rgba(255,255,255,0.75)')
  fill.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = fill
  g.fillRect(-13, -42, 26, 84)
}

/** Half a dim rainbow arch, fading into the floor. */
const rainbow: Painter = (g, t) => {
  const image = sprite('rainbow', 380, 190, (s) => {
    const fill = s.createRadialGradient(190, 190, 0, 190, 190, 190)
    const stops = [[0.58, '#c77dff00'], [0.64, '#c77dff99'], [0.7, '#5aa9ffaa'], [0.76, '#74d680aa'], [0.82, '#ffe066bb'], [0.88, '#ffb347aa'], [0.93, '#ff6b6b99'], [1, '#ff6b6b00']] as const
    for (const [at, color] of stops) fill.addColorStop(at, color)
    s.fillStyle = fill
    s.fillRect(0, 0, 380, 190)
    const fade = s.createLinearGradient(0, 0, 0, 190)
    fade.addColorStop(0.72, '#000')
    fade.addColorStop(1, 'rgba(0,0,0,0)')
    s.globalCompositeOperation = 'destination-in'
    s.fillStyle = fade
    s.fillRect(0, 0, 380, 190)
  })
  stamp(g, image, 100, 177, 190, 95, 0.85 + 0.15 * Math.sin((t / 5) * Math.PI * 2))
}

/** A pillar of light rising from the floor, fading toward the top. */
const pillar = (x: number, w: number, color: string, seconds: number): Painter => (g, t) => {
  const image = sprite(`pillar ${color}`, 64, 148, (s) => {
    const up = s.createLinearGradient(0, 0, 0, 148)
    up.addColorStop(0, clear(color))
    up.addColorStop(1, color)
    s.fillStyle = up
    s.fillRect(0, 0, 64, 148)
    const sides = s.createLinearGradient(0, 0, 64, 0)
    sides.addColorStop(0, 'rgba(0,0,0,0)')
    sides.addColorStop(0.35, '#000')
    sides.addColorStop(0.65, '#000')
    sides.addColorStop(1, 'rgba(0,0,0,0)')
    s.globalCompositeOperation = 'destination-in'
    s.fillStyle = sides
    s.fillRect(0, 0, 64, 148)
  })
  stamp(g, image, x, 146, w, 148, 0.85 + 0.15 * Math.sin((t / seconds) * Math.PI * 2))
}

/** Sun rays behind the pot, cut at the floor level. */
function sunbeams(): Painter {
  const beams = rays(100, 185, 96, '#ffd75a88', 12, 26)
  return (g, t, box) => {
    g.beginPath()
    g.rect(0, 78, 200, 144)
    g.clip()
    beams(g, t, box)
  }
}

/** An oval nebula cloud rotating slowly. */
const nebula = (x: number, y: number, w: number, h: number, color: string, seconds: number): Painter => (g, t) =>
  stamp(g, glowSprite(color), x, y, w, h, 1, (t / seconds) * Math.PI * 2)

const planetSprite = (light: string, dark: string) => () =>
  sprite(`planet ${light}`, 48, 48, (g) => {
    g.shadowColor = light
    g.shadowBlur = 10
    const fill = g.createRadialGradient(19, 18, 0, 24, 24, 16)
    fill.addColorStop(0, '#ffffff')
    fill.addColorStop(0.3, light)
    fill.addColorStop(1, dark)
    g.fillStyle = fill
    g.beginPath()
    g.arc(24, 24, 16, 0, Math.PI * 2)
    g.fill()
  })

const planets = () => orbit({
  x: 100, y: 190, rx: 84, ry: 22, ring: '#d6ccff',
  items: [
    { image: planetSprite('#ffd36b', '#e8872e'), size: 22, seconds: 7 },
    { image: planetSprite('#a5ecff', '#3f8fe0'), size: 15, seconds: 7, delay: -3.5 },
    { image: planetSprite('#ffc2e2', '#e0589c'), size: 10, seconds: 11, delay: -2 }
  ]
})

const effect = (back: Painter[], front: Painter[] = []): Effect => ({ back, front })
const galaxy = planets()

export const POT_EFFECTS: Record<string, Effect> = {
  // Rare: gentle.
  'pot-melon': effect([leaves()]),
  'pot-barrel': effect([floor('#ffd76a55', 140), fireflies()]),
  // Epic: has a glow and one accent.
  'pot-sun': effect(
    [sunbeams(), halo(100, 182, 190, 110, '#ffc53a88'), floor('#ffdc6e88'), motes(12, ['#ffd54a', '#ffae2b'])],
    [twinkles(4, ['#fff6c2'], { size: 11 })]
  ),
  'pot-night': effect([
    halo(100, 180, 196, 120, '#5c6dff77', 5), floor('#8f9bff77'), twinkles(12, ['#fff3b0', '#cdd6ff', '#ffffff']),
    motes(6, ['#a9b6ff'], { size: 7, seconds: 6 }), comet(170, 124, '#aab6ff', 5)
  ]),
  // Legend: brilliant.
  'pot-rainbow': effect(
    [halo(100, 185, 196, 112, '#ffd9ee99'), rainbow, floor('#a8e6ff99', 176), motes(16, ['#ff6b9a', '#ffc93c', '#74d680', '#5aa9ff', '#c77dff'], { size: 10, rise: 80, spread: 170 })],
    [shimmer, twinkles(8, ['#ff8fbf', '#7cc4ff', '#ffd84a'], { size: 14, salt: 40 })]
  ),
  'pot-royal': effect(
    [
      halo(100, 176, 214, 140, '#ffc21aaa', 3.6), pillar(100, 150, '#ffd23f99', 3), pillar(42, 34, '#ffe58acc', 2.2), pillar(158, 34, '#ffe58acc', 2.7),
      floor('#ffd23fee', 196), pulse(100, 218, 150, 26, '#ffe28a'), pulse(100, 218, 150, 26, '#ffe28a', 2.8, 0.5),
      motes(24, ['#ffd23f', '#ffb21a', '#fff0a0'], { size: 11, rise: 90, spread: 160, seconds: 3.6 })
    ],
    [shimmer, twinkles(10, ['#fff6c2', '#ffd23f'], { size: 19, salt: 50 })]
  ),
  // Mythic: overwhelming.
  'pot-phoenix': effect(
    [
      halo(100, 172, 216, 150, '#ff3d1f99', 2.4), halo(100, 190, 160, 100, '#ffb02ebb', 1.6), floor('#ff5a1fdd', 200), flames(),
      motes(26, ['#ff7a29', '#ffd23f', '#ff3d1f'], { size: 8, rise: 120, spread: 170, seconds: 2.8, y: 215 })
    ],
    [motes(8, ['#ffd23f'], { size: 6, rise: 90, spread: 90, seconds: 2.4, y: 220 }), shimmer]
  ),
  'pot-galaxy': effect(
    [
      halo(100, 176, 216, 144, '#6a3df099', 5), nebula(78, 168, 110, 76, '#ff6fd077', 11), nebula(124, 196, 120, 70, '#3fd0ff77', -14), floor('#8f7cf0cc', 196),
      galaxy.back, twinkles(18, ['#ffffff', '#c9b8ff', '#8fe3ff', '#ffc2e8'], { size: 12, salt: 60 }),
      motes(12, ['#b49cff', '#7fd8ff'], { size: 8, rise: 90, spread: 180, seconds: 5 }), comet(178, 112, '#c9b8ff', 3.8), comet(96, 106, '#8fe3ff', 5.4, 2)
    ],
    [galaxy.front, shimmer]
  )
}
