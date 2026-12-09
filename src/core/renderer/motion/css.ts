import { isStill, onFrame, slowFps } from './clock'

/**
 * Endlessly looping CSS motion forces the machine to draw at the screen's refresh rate (up to 120 frames/second). Here the app keeps them still
 * and then pushes them on the shared beat itself, so just write `animation: … infinite` as usual. One-shot motion
 * (window pop-out, page slide-up) is left alone to stay smooth.
 */
export function steadyCss(): void {
  const held = new Set<Animation>()
  let release: (() => void) | undefined
  let looking = false

  const step = (seconds: number) => {
    for (const animation of held) {
      const target = (animation.effect as KeyframeEffect | null)?.target
      if (animation.playState === 'idle' || !target?.isConnected) {
        held.delete(animation)
        continue
      }
      if (isStill(target)) continue
      // Changing a stroke inside an SVG repaints the whole shape, far more expensive than sliding a layer: push it less often.
      const redraws = target instanceof SVGElement && !(target instanceof SVGSVGElement)
      const slow = slowFps()
      const time = (redraws ? Math.floor(seconds * slow) / slow : seconds) * 1000
      if (animation.currentTime !== time) animation.currentTime = time
    }
    if (!held.size) {
      release?.()
      release = undefined
    }
  }

  const take = () => {
    looking = false
    for (const animation of document.getAnimations()) {
      if (held.has(animation) || animation.effect?.getComputedTiming().iterations !== Infinity) continue
      animation.pause()
      animation.currentTime = performance.now()
      held.add(animation)
    }
    if (held.size) release ??= onFrame(step)
  }

  // Many animations often start at the same time: batch them and look once.
  document.addEventListener('animationstart', () => {
    if (looking) return
    looking = true
    setTimeout(take)
  }, true)
}
