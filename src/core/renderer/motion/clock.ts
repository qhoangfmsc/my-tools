/**
 * Nhịp chuyển động chung của cả app. Mọi thứ chạy lặp (canvas, chuyển động CSS) đều vẽ cùng một khung,
 * vì máy tốn theo số khung hình mỗi giây chứ không theo số vật đang động.
 * Như game: đang bấm thì mượt, chỉ ngắm thì chậm bớt, sang app khác thì chậm nữa, ẩn cửa sổ thì dừng hẳn.
 */
export const FPS = { active: 30, watching: 20, away: 10, hidden: 0 } as const
/** Nhịp cho thứ phải vẽ lại cả hình (SVG, bầu trời) mà chuyển động chậm. */
export const SLOW_FPS = 12
/** Không đụng chuột phím chừng này thì coi là chỉ đang ngắm. */
export const IDLE_MS = 10_000

export function fpsFor({ shown, focused, idle }: { shown: boolean; focused: boolean; idle: number }): number {
  if (!shown) return FPS.hidden
  if (!focused) return FPS.away
  return idle < IDLE_MS ? FPS.active : FPS.watching
}

/** `seconds` cùng thang với `performance.now() / 1000`. */
export type Tick = (seconds: number) => void

const ticks = new Set<Tick>()
let timer: ReturnType<typeof setTimeout> | undefined
let frame = 0
let shown = true
let focused = true
let touched = 0
let listening = false

function stop() {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  timer = undefined
  frame = 0
}

function schedule() {
  if (timer !== undefined || frame || !ticks.size) return
  const fps = fpsFor({ shown, focused, idle: performance.now() - touched })
  if (!fps) return
  // Hẹn giờ rồi mới xin khung hình: màn 120 Hz không bị đánh thức vô ích giữa hai nhịp.
  timer = setTimeout(() => {
    timer = undefined
    frame = requestAnimationFrame((now) => {
      frame = 0
      for (const tick of ticks) tick(now / 1000)
      schedule()
    })
  }, 1000 / fps - 6)
}

/** Đổi nhịp ngay, không đợi hết khoảng chờ cũ. */
function retime() {
  stop()
  schedule()
}

function listen() {
  if (listening) return
  listening = true
  focused = document.hasFocus()
  const look = () => {
    focused = document.hasFocus()
    retime()
  }
  window.addEventListener('focus', look)
  window.addEventListener('blur', look)
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel']) {
    window.addEventListener(type, () => (touched = performance.now()), { capture: true, passive: true })
  }
  // Cửa sổ chính không tự giảm nhịp khi bị ẩn (để còn ghi âm), nên phần nền phải báo.
  window.core?.onEvent((event) => {
    if (event.type !== 'window') return
    shown = event.shown
    retime()
  })
}

/** Gọi `tick` mỗi nhịp cho tới khi gọi hàm trả về. */
export function onFrame(tick: Tick): () => void {
  listen()
  ticks.add(tick)
  schedule()
  return () => {
    ticks.delete(tick)
    if (!ticks.size) stop()
  }
}
