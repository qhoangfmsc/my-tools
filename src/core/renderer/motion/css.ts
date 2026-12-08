import { isStill, onFrame, slowFps } from './clock'

/**
 * Chuyển động CSS lặp mãi bắt máy vẽ theo tần số màn hình (tới 120 khung/giây). Ở đây app giữ chúng đứng yên
 * rồi tự đẩy theo nhịp chung, nên cứ viết `animation: … infinite` như thường. Chuyển động chạy một lần
 * (cửa sổ bật ra, trang trượt lên) để nguyên cho mượt.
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
      // Nét bên trong SVG đổi là phải vẽ lại cả hình, đắt hơn hẳn trượt một lớp: đẩy thưa hơn.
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

  // Nhiều chuyển động hay bắt đầu cùng lúc: gom lại xem một lần.
  document.addEventListener('animationstart', () => {
    if (looking) return
    looking = true
    setTimeout(take)
  }, true)
}
