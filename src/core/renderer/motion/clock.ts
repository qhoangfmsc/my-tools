/**
 * The shared motion beat of the whole app. Everything that loops (canvas, CSS motion) is drawn on the same frame,
 * because the machine pays per frame per second, not per moving object.
 * Like a game: smooth while interacting, slower when just watching, slower still in another app, fully stopped when the window is hidden.
 * Areas that are covered (behind a popup) marked `data-still` stand still, so nothing nobody sees gets drawn.
 */
export const FPS = { active: 24, watching: 15, away: 8, hidden: 0 } as const
/** Beat for things that must be fully redrawn (SVG, sky) yet move slowly. */
export const SLOW_FPS = 10
/** No mouse or keyboard input for this long counts as just watching. */
export const IDLE_MS = 10_000

/** `rate`: the frame rate the user picked, kept for the whole time the app is being looked at. */
export function fpsFor({ shown, focused, idle, rate }: { shown: boolean; focused: boolean; idle: number; rate?: number | null }): number {
  if (!shown) return FPS.hidden
  if (!focused) return FPS.away
  if (rate) return rate
  return idle < IDLE_MS ? FPS.active : FPS.watching
}

/** An element inside a `data-still` area does not need drawing yet. */
export const isStill = (element: Element) => element.closest('[data-still]') !== null

/** If a smoother rate is chosen, sparse drawing also gets denser (by half), otherwise there would be no visible difference. */
export const slowFpsFor = (rate: number | null) => (rate ? Math.max(SLOW_FPS, rate / 2) : SLOW_FPS)

let chosen: number | null = null
export const slowFps = () => slowFpsFor(chosen)

/** A mini app that lets the user pick smoothness sets it when entering its screen and returns `null` when leaving. */
export function setFrameRate(rate: number | null): void {
  chosen = rate
  retime()
}

/** `seconds` uses the same scale as `performance.now() / 1000`. */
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
  const fps = fpsFor({ shown, focused, idle: performance.now() - touched, rate: chosen })
  if (!fps) return
  // Set a timer before asking for a frame: a 120 Hz display is not woken needlessly between two beats.
  timer = setTimeout(() => {
    timer = undefined
    frame = requestAnimationFrame((now) => {
      frame = 0
      for (const tick of ticks) tick(now / 1000)
      schedule()
    })
  }, Math.max(0, 1000 / fps - 6))
}

/** Change the beat immediately, without waiting for the old delay to finish. */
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
  // The main window does not slow down when hidden (so recording can continue), so the background part must report it.
  window.core?.onEvent((event) => {
    if (event.type !== 'window') return
    shown = event.shown
    retime()
  })
}

/** Calls `tick` every beat until the returned function is called. */
export function onFrame(tick: Tick): () => void {
  listen()
  ticks.add(tick)
  schedule()
  return () => {
    ticks.delete(tick)
    if (!ticks.size) stop()
  }
}
