/**
 * Nét vẽ hiệu ứng của vườn: vầng sáng, đốm bay, sao, tia, quỹ đạo. Toạ độ tính theo khung chậu 200×230.
 * Bộ máy vẽ và nhịp khung hình là phần chung ở `core/renderer/motion/`.
 */
import { between, breath, clear, cycle, dotSprite, glowSprite, rand, sprite, stamp, starSprite, times, track, type Painter } from '../../../../core/renderer/motion/canvas'

export interface Effect { back: Painter[]; front: Painter[] }

/** Vầng sáng mềm, phập phồng nhẹ. */
export const halo = (x: number, y: number, w: number, h: number, color: string, seconds = 4): Painter => (g, t) => {
  const k = breath(t, seconds)
  const scale = 0.95 + 0.11 * k
  stamp(g, glowSprite(color), x, y, w * scale, h * scale, 0.7 + 0.3 * k)
}

/** Ánh sáng hắt xuống sàn. */
export const floor = (color: string, w = 160) => halo(100, 218, w, 30, color, 3.4)

/** Đốm sáng bay lên, lượn nhẹ sang hai bên rồi tan. */
export function motes(count: number, colors: readonly string[], { size = 8, rise = 70, spread = 150, seconds = 4, y = 205 } = {}): Painter {
  const dots = times(count, (i) => ({
    x: 100 + (rand(i, 2) - 0.5) * spread, y: y - rand(i, 3) * 40, size: size * between(i, 4, 0.6, 1.3),
    seconds: seconds * between(i, 5, 0.8, 1.4), offset: rand(i, 9), sway: between(i, 6, -12, 12), rise: rise * between(i, 7, 0.6, 1.2), color: colors[i % colors.length]!
  }))
  return (g, t) => {
    for (const dot of dots) {
      const p = cycle(t, dot.seconds, dot.offset)
      const scale = track(p, [[0, 0.5], [0.5, 1], [1, 0.4]])
      stamp(g, dotSprite(dot.color), dot.x + Math.sin(p * Math.PI) * dot.sway, dot.y - p * dot.rise, dot.size * scale * 1.4, dot.size * scale * 1.4, track(p, [[0, 0], [0.2, 1], [1, 0]]))
    }
  }
}

/** Sao loé lên rồi tắt, tại các chỗ cho bởi `place`. */
export function twinkles(count: number, colors: readonly string[], { size = 12, salt = 20, place }: { size?: number; salt?: number; place?: (i: number) => readonly [number, number] } = {}): Painter {
  const stars = times(count, (i) => {
    // Mặc định chia đều hai bên chậu để không đè lên thân chậu.
    const [x, y] = place?.(i) ?? [100 + (i % 2 ? 1 : -1) * between(i, salt, 42, 88), between(i, salt + 1, 130, 214)]
    return { x, y, size: size * between(i, salt + 2, 0.5, 1.2), seconds: between(i, salt + 3, 1.8, 3.4), offset: rand(i, 9), color: colors[i % colors.length]! }
  })
  return (g, t) => {
    for (const star of stars) {
      const k = Math.sin(cycle(t, star.seconds, star.offset) * Math.PI)
      stamp(g, starSprite(star.color), star.x, star.y, star.size * (0.2 + 0.8 * k) * 1.2, star.size * (0.2 + 0.8 * k) * 1.2, k, k * 0.8)
    }
  }
}

/** Vệt sao băng thỉnh thoảng lướt qua. */
export const comet = (x: number, y: number, color: string, seconds: number, delay = 0): Painter => (g, t) => {
  const p = cycle(t - delay, seconds)
  if (p < 0.7) return
  const q = (p - 0.7) / 0.3
  g.globalAlpha = track(q, [[0, 0], [0.2, 1], [1, 0]])
  g.translate(x - 70 * q * q, y + 34 * q * q)
  g.rotate(-0.45)
  const fill = g.createLinearGradient(-18, 0, 18, 0)
  fill.addColorStop(0, '#ffffff')
  fill.addColorStop(0.5, color)
  fill.addColorStop(1, clear(color))
  g.fillStyle = fill
  g.fillRect(-18, -1, 36, 2)
}

/** Vòng elip sáng nở ra rồi tan. */
export const pulse = (x: number, y: number, w: number, h: number, color: string, seconds = 2.8, offset = 0, width = 1.6): Painter => (g, t) => {
  const p = cycle(t, seconds, offset)
  const scale = 0.4 + 0.85 * (1 - (1 - p) ** 2)
  g.globalAlpha = 0.9 * (1 - p)
  g.strokeStyle = color
  g.lineWidth = width
  g.beginPath()
  g.ellipse(x, y, (w / 2) * scale, (h / 2) * scale, 0, 0, Math.PI * 2)
  g.stroke()
}

/** Tia sáng toả tròn, xoay chậm; tan dần ra rìa. */
export function rays(x: number, y: number, radius: number, color: string, count: number, seconds: number): Painter {
  return (g, t) => {
    const image = sprite(`rays ${color} ${count}`, 384, 384, (s) => {
      const fill = s.createConicGradient(0, 192, 192)
      for (let i = 0; i < count; i++) {
        fill.addColorStop(i / count, clear(color))
        fill.addColorStop((i + 0.3) / count, color)
        fill.addColorStop((i + 0.6) / count, clear(color))
      }
      s.fillStyle = fill
      s.fillRect(0, 0, 384, 384)
      const mask = s.createRadialGradient(192, 192, 0, 192, 192, 192)
      mask.addColorStop(0.35, '#000')
      mask.addColorStop(1, 'rgba(0,0,0,0)')
      s.globalCompositeOperation = 'destination-in'
      s.fillStyle = mask
      s.fillRect(0, 0, 384, 384)
    })
    stamp(g, image, x, y, radius * 2, radius * 2, 1, (t / seconds) * Math.PI * 2)
  }
}

export interface Orbiter {
  image: () => HTMLCanvasElement
  /** Hình dùng cho đuôi; bỏ trống thì đuôi là chính hình đó. */
  trail?: () => HTMLCanvasElement
  size: number
  seconds: number
  delay?: number
}

/**
 * Các vật bay quanh theo quỹ đạo elip: nửa sau vẽ ở lớp khuất, nửa trước ở lớp trên cùng, có đuôi mờ dần.
 * `ring` thì vẽ luôn đường quỹ đạo.
 */
export function orbit({ x, y, rx, ry, tilt = 0, ring, tail = 0, items }: {
  x: number; y: number; rx: number; ry: number; tilt?: number; ring?: string; tail?: number; items: readonly Orbiter[]
}): { back: Painter; front: Painter } {
  const half = (front: boolean): Painter => (g, t) => {
    g.translate(x, y)
    g.rotate(tilt)
    if (ring) {
      g.globalAlpha = 0.75
      g.strokeStyle = ring
      g.lineWidth = 1.2
      g.beginPath()
      g.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2)
      g.stroke()
      g.globalAlpha = 1
    }
    for (const item of items) {
      // Đuôi nằm phía vừa đi qua, nên vật quay ngược thì đuôi cũng đảo bên.
      const turn = Math.sign(item.seconds)
      for (let i = tail; i >= 0; i--) {
        // Các đốm đuôi xếp sát nhau để thành một vệt liền.
        const angle = ((t - (item.delay ?? 0)) / item.seconds) * Math.PI * 2 - turn * i * 0.055
        if (Math.sin(angle) >= 0 !== front) continue
        const fade = 1 - i / (tail + 1)
        const size = item.size * (1 + 0.2 * Math.sin(angle)) * (i ? 0.3 + 0.45 * fade : 1)
        stamp(g, i && item.trail ? item.trail() : item.image(), Math.cos(angle) * rx, Math.sin(angle) * ry, size, size, i ? 0.7 * fade : 1)
      }
    }
  }
  return { back: half(false), front: half(true) }
}
