/**
 * Halo of rare plants: Common and Uncommon have none; from Rare it grows more splendid up to Mythic.
 * Drawn for a grown plant (canopy around the point (100, 82)); a small plant has the whole effect shrunk and lowered.
 */
import type { Rarity } from '../../shared/catalog'
import { between, cycle, dotSprite, rand, sprite, stamp, starSprite, times, track, type Painter } from '../../../../core/renderer/motion/canvas'
import { halo, motes, orbit, pulse, rays, twinkles, type Effect } from './fx'

/** The canopy's centre point and the effect's size by stage. */
const CROWNS = [[138, 0.36], [128, 0.48], [114, 0.66], [92, 0.88], [82, 1]] as const

/** A random spot in a ring around the canopy. */
const around = (salt: number, near: number, far: number) => (i: number) => {
  const angle = rand(i, salt) * Math.PI * 2
  const reach = between(i, salt + 1, near, far)
  return [100 + Math.cos(angle) * reach, 82 + Math.sin(angle) * reach * 0.85] as const
}

const orb = (color: string, size: number, seconds: number, delay = 0) => ({ image: () => dotSprite(color), size, seconds, delay })
const star = (color: string, size: number, seconds: number, delay = 0) => ({ image: () => starSprite(color), trail: () => dotSprite(color), size, seconds, delay })

const petalSprite = (color: string) =>
  sprite(`petal ${color}`, 40, 40, (g) => {
    g.fillStyle = color
    g.fill(new Path2D('M20 4C34 10 34 30 20 36 6 30 6 10 20 4Z'))
  })

/** Petals tumbling down around the plant. */
function petals(count: number, colors: readonly string[]): Painter {
  const items = times(count, (i) => ({
    x: between(i, 71, 28, 172), size: between(i, 72, 7, 12), seconds: between(i, 73, 3.5, 6), offset: rand(i, 74),
    sway: between(i, 75, 8, 18), color: colors[i % colors.length]!
  }))
  return (g, t) => {
    for (const petal of items) {
      const p = cycle(t, petal.seconds, petal.offset)
      stamp(g, petalSprite(petal.color), petal.x + Math.sin(p * Math.PI * 3) * petal.sway, 10 + p * 140, petal.size, petal.size,
        track(p, [[0, 0], [0.15, 1], [0.8, 1], [1, 0]]), p * Math.PI * 4)
    }
  }
}

/** A seven-colour aurora band swirling around the canopy. */
const aurora: Painter = (g, t) => {
  const image = sprite('aurora', 384, 384, (s) => {
    const fill = s.createConicGradient(0, 192, 192)
    const colors = ['#ff5d73', '#ff9f43', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff5d73']
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
    s.fillStyle = fill
    s.fillRect(0, 0, 384, 384)
    const mask = s.createRadialGradient(192, 192, 0, 192, 192, 192)
    mask.addColorStop(0.4, 'rgba(0,0,0,0)')
    mask.addColorStop(0.68, 'rgba(0,0,0,0.75)')
    mask.addColorStop(1, 'rgba(0,0,0,0)')
    s.globalCompositeOperation = 'destination-in'
    s.fillStyle = mask
    s.fillRect(0, 0, 384, 384)
  })
  const scale = 1 + 0.05 * Math.sin(t * 1.7)
  stamp(g, image, 100, 82, 158 * scale, 158 * scale, 0.7, t * 0.55)
}

function build(rarity: Rarity): Effect {
  if (rarity === 'rare') {
    return {
      back: [
        halo(100, 84, 160, 150, '#4d96ff66', 4.5),
        motes(8, ['#6db6ff', '#a8d4ff'], { size: 8, rise: 90, spread: 120, seconds: 4.5, y: 150 })
      ],
      front: [twinkles(8, ['#4d96ff', '#9fd0ff', '#ffffff'], { size: 14, salt: 80, place: around(81, 44, 74) })]
    }
  }
  if (rarity === 'epic') {
    const ring = orbit({ x: 100, y: 96, rx: 72, ry: 22, tilt: -0.22, tail: 14, items: [orb('#c77dff', 17, 4), orb('#ff9de2', 14, 4, -1.33), orb('#a98bff', 14, 4, -2.66)] })
    return {
      back: [
        halo(100, 82, 164, 154, '#a855f788', 4), halo(100, 82, 112, 106, '#ff9de266', 2.8),
        motes(16, ['#c77dff', '#ff9de2', '#d9b8ff'], { size: 9, rise: 120, spread: 130, seconds: 3.8, y: 150 }), ring.back
      ],
      front: [ring.front, twinkles(10, ['#b46bff', '#ff9de2', '#ffffff'], { size: 15, salt: 90, place: around(91, 40, 80) })]
    }
  }
  if (rarity === 'legend') {
    const outer = orbit({ x: 100, y: 92, rx: 80, ry: 24, tilt: -0.3, tail: 16, ring: '#ffd54a', items: [orb('#ffc21a', 18, 4.2), orb('#fff0a0', 13, 4.2, -2.1)] })
    const inner = orbit({ x: 100, y: 76, rx: 62, ry: 18, tilt: 0.38, tail: 14, items: [star('#ffd23f', 17, 3), star('#fff6c2', 12, 3, -1.5)] })
    return {
      back: [
        rays(100, 82, 82, '#ffcf3fbb', 14, 18), rays(100, 82, 64, '#fff1a888', 9, -13), halo(100, 82, 156, 150, '#ffc21a99', 3.6),
        pulse(100, 82, 128, 120, '#ffe28a', 3.2), outer.back, inner.back,
        motes(20, ['#ffd23f', '#ffb21a', '#fff0a0'], { size: 9, rise: 130, spread: 150, seconds: 3.4, y: 152 })
      ],
      front: [outer.front, inner.front, twinkles(12, ['#f5b301', '#ffe27a', '#ffffff'], { size: 18, salt: 100, place: around(101, 36, 84) })]
    }
  }
  const colors = ['#ff5d73', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f43']
  const first = orbit({ x: 100, y: 84, rx: 84, ry: 25, tilt: -0.42, tail: 16, items: colors.slice(0, 3).map((color, i) => star(color, 20, 3.6, -1.2 * i)) })
  const second = orbit({ x: 100, y: 84, rx: 80, ry: 24, tilt: 0.42, tail: 16, items: colors.slice(3).map((color, i) => star(color, 18, -4.4, 1.47 * i)) })
  return {
    back: [
      halo(100, 82, 168, 156, '#ff3d5a77', 2.6), aurora, rays(100, 82, 82, '#ff6b4a77', 16, 14), rays(100, 82, 64, '#ffd23f88', 10, -9),
      halo(100, 82, 104, 98, '#fff3b0aa', 1.9), pulse(100, 82, 128, 122, '#ff8fa3', 2.4, 0, 1.8), pulse(100, 82, 128, 122, '#ffd23f', 2.4, 0.5, 1.4),
      first.back, second.back, motes(18, ['#ff7a29', '#ffd23f', '#ff4d6d'], { size: 9, rise: 140, spread: 150, seconds: 3, y: 154 })
    ],
    front: [first.front, second.front, petals(16, ['#ff5d73', '#ff9f43', '#ffd93d', '#ff7ed4']), twinkles(12, ['#ff4d6d', '#ffd23f', '#ffffff'], { size: 18, salt: 110, place: around(111, 34, 90) })]
  }
}

const built = new Map<string, Effect>()

/** A plant's effect at one stage, or `undefined` if the plant is not rare enough. */
export function plantEffect(rarity: Rarity, stage: number): Effect | undefined {
  if (rarity === 'common' || rarity === 'uncommon') return undefined
  const key = `${rarity} ${stage}`
  let effect = built.get(key)
  if (!effect) {
    const [y, scale] = CROWNS[stage]!
    const place = (paint: Painter): Painter => (g, t, box) => {
      g.translate(100, y)
      g.scale(scale, scale)
      g.translate(-100, -82)
      paint(g, t, box)
    }
    const full = build(rarity)
    effect = { back: full.back.map(place), front: full.front.map(place) }
    built.set(key, effect)
  }
  return effect
}
