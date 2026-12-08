/**
 * Vẽ hiệu ứng lên canvas theo nhịp chung. Mỗi nét vẽ là một hàm của thời gian, không giữ trạng thái;
 * hình phức tạp vẽ một lần thành "con dấu" (sprite) rồi dán lại, như game vẫn làm.
 */
import { isStill, onFrame, slowFps } from './clock'

/** Phần khung đang được nhìn: [x, y, rộng, cao]. */
export type View = readonly [number, number, number, number]
export interface Box { width: number; height: number }
/** `t` tính bằng giây; `box` là cỡ vùng vẽ theo đúng hệ toạ độ đang dùng. */
export type Painter = (g: CanvasRenderingContext2D, t: number, box: Box) => void

/**
 * Cho `painters` chạy trên canvas tới khi gọi hàm trả về. Có `view` thì vẽ theo toạ độ đó, không thì theo
 * điểm ảnh CSS của canvas. `slow`: vẽ thưa hơn, cho cảnh trôi chậm.
 * Bật "giảm chuyển động" thì chỉ vẽ một hình đứng yên.
 */
export function animate(canvas: HTMLCanvasElement, painters: readonly Painter[], view?: View, slow?: boolean): () => void {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let size: Box = { width: 0, height: 0 }
  let visible = true

  const draw = (t: number) => {
    const g = canvas.getContext('2d')
    if (!g || !canvas.width || !visible) return
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, canvas.width, canvas.height)
    const k = canvas.width / (view ? view[2] : size.width)
    g.setTransform(k, 0, 0, k, view ? -view[0] * k : 0, view ? -view[1] * k : 0)
    const box = view ? { width: view[2], height: view[3] } : size
    for (const paint of painters) {
      g.save()
      paint(g, t, box)
      g.restore()
    }
  }

  const resize = new ResizeObserver(() => {
    size = { width: canvas.clientWidth, height: canvas.clientHeight }
    // Hiệu ứng mờ mềm nên không cần nét tới mức Retina.
    const ratio = Math.min(window.devicePixelRatio, 1.5)
    canvas.width = Math.round(size.width * ratio)
    canvas.height = Math.round(size.height * ratio)
    draw(still ? 1.3 : performance.now() / 1000)
  })
  resize.observe(canvas)
  // Cuộn khuất (danh sách ở tiệm, sổ sưu tầm) thì thôi vẽ.
  const watch = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting))
  watch.observe(canvas)
  let drawn = -1
  const release = still ? undefined : onFrame((t) => {
    // Làm tròn theo mốc chung để các lớp thưa cùng vẽ ở một khung.
    const slot = slow ? Math.floor(t * slowFps()) : t
    if (slot === drawn || isStill(canvas)) return
    drawn = slot
    draw(t)
  })
  return () => {
    release?.()
    resize.disconnect()
    watch.disconnect()
  }
}

/** Số giả ngẫu nhiên cố định trong [0, 1): mỗi hạt một vẻ nhưng không đổi giữa các lần vẽ. */
export const rand = (i: number, salt = 1) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}
export const between = (i: number, salt: number, from: number, to: number) => from + rand(i, salt) * (to - from)
export const times = <T>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i))
/** Vị trí trong một vòng lặp dài `seconds`, từ 0 tới 1. */
export const cycle = (t: number, seconds: number, offset = 0) => (((t / seconds + offset) % 1) + 1) % 1
/** Phập phồng mượt 0 → 1 → 0 sau mỗi `seconds`. */
export const breath = (t: number, seconds: number) => (1 - Math.cos((t / seconds) * Math.PI * 2)) / 2

/** Nội suy mượt qua các mốc [vị trí, giá trị]. */
export function track(p: number, stops: readonly (readonly [number, number])[]): number {
  for (let i = 1; i < stops.length; i++) {
    const [to, next] = stops[i]!
    if (p <= to) {
      const [from, value] = stops[i - 1]!
      const k = (p - from) / (to - from || 1)
      return value + (next - value) * k * k * (3 - 2 * k)
    }
  }
  return stops.at(-1)![1]
}

const sprites = new Map<string, HTMLCanvasElement>()
/** Hình vẽ một lần rồi dán lại nhiều lần. */
export function sprite(key: string, width: number, height: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let canvas = sprites.get(key)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    paint(canvas.getContext('2d')!)
    sprites.set(key, canvas)
  }
  return canvas
}

/** Cùng màu nhưng trong suốt, để vầng sáng tan mà không ngả xám. */
export const clear = (color: string) => `${color.slice(0, 7)}00`

const radial = (key: string, stops: readonly (readonly [number, string])[]) =>
  sprite(key, 96, 96, (g) => {
    const fill = g.createRadialGradient(48, 48, 0, 48, 48, 48)
    for (const [at, color] of stops) fill.addColorStop(at, color)
    g.fillStyle = fill
    g.fillRect(0, 0, 96, 96)
  })
export const glowSprite = (color: string) => radial(`glow ${color}`, [[0, color], [1, clear(color)]])
export const dotSprite = (color: string) => radial(`dot ${color}`, [[0, '#ffffff'], [0.2, '#ffffff'], [0.45, color], [1, clear(color)]])

const STAR = 'M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z'
export const starSprite = (color: string) =>
  sprite(`star ${color}`, 48, 48, (g) => {
    g.setTransform(2, 0, 0, 2, 24, 24)
    g.fillStyle = color
    g.fill(new Path2D(STAR))
  })

/** Dán hình tâm tại (x, y). */
export function stamp(g: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, w: number, h = w, alpha = 1, turn = 0) {
  if (alpha <= 0 || w <= 0 || h <= 0) return
  g.save()
  g.globalAlpha *= Math.min(1, alpha)
  g.translate(x, y)
  if (turn) g.rotate(turn)
  g.drawImage(image, -w / 2, -h / 2, w, h)
  g.restore()
}
