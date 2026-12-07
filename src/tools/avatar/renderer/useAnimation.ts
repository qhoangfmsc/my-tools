import { useEffect, useRef, useState } from 'react'
import { buildDemo, type DemoStep } from '../shared/demo'
import type { AvatarSettings, Effect, Expression, Rule } from '../shared/types'
import { createMouth, createReaction, limits, type Mouth } from './mouth'

const FRAME_MS = 40

/** Mọi nhân vật nhận cùng một bộ thông tin. */
export interface CharacterProps {
  settings: AvatarSettings
  /** Biểu cảm đang chọn bằng nút hoặc phím tắt. */
  expression: Expression
  demo: number | null
  level: { current: number }
}

/** Chuyển động theo hiệu ứng: [dịch ngang, dịch dọc, nghiêng thêm]. */
function motion(effect: Effect, talking: boolean, now: number): [number, number, number] {
  if (!talking || effect === 'calm') return [0, 0, talking ? 0 : Math.sin(now / 2600) * 0.5]
  if (effect === 'jump') return [0, -Math.abs(Math.sin(now / 130)) * 30, Math.sin(now / 300) * 2]
  if (effect === 'shake') return [Math.sin(now / 26) * 8, 0, Math.sin(now / 40) * 1.2]
  return [0, -Math.abs(Math.sin(now / 120)) * 9, Math.sin(now / 430) * 1.3]
}

/** Âm lượng giả cho màn xem thử, đặt đúng vùng theo các mốc đang chỉnh. */
function pretend(voice: DemoStep['voice'], { talk, steps }: ReturnType<typeof limits>, now: number): number {
  if (voice === 'silent') return 0
  const index = voice === 'talk' ? -1 : steps.findIndex((s) => s.rule.id === voice.id)
  const floor = index < 0 ? talk : steps[index]!.limit
  const ceiling = steps[index + 1]?.limit ?? floor * 1.5
  return ((floor + ceiling) / 2) * (1 + 0.02 * Math.sin(now / 70))
}

/** Phần "diễn" chung của mọi nhân vật: nghe giọng, mấp máy miệng, chớp mắt, đổi biểu cảm và cử động. */
export function useAnimation({ settings, expression, demo, level }: CharacterProps) {
  const [frame, setFrame] = useState({ now: 0, talking: false, mouth: 0 as Mouth, blink: false, rule: null as Rule | null, idle: false })
  const latest = useRef({ settings, demo, expression })
  latest.current = { settings, demo, expression }

  // Đồng hồ riêng thay vì requestAnimationFrame: vẫn chạy đều khi cửa sổ bị che.
  useEffect(() => {
    const speak = createMouth()
    const react = createReaction()
    let nextBlink = performance.now() + 2000
    let activeAt = performance.now()
    let chosen = latest.current.expression
    const timer = setInterval(() => {
      const now = performance.now()
      const blink = now >= nextBlink
      if (now >= nextBlink + 130) nextBlink = now + (Math.random() < 0.15 ? 180 : 2200 + Math.random() * 3800)
      const { settings, demo, expression } = latest.current
      const marks = limits(settings.sensitivity, settings.rules)
      const step = demo === null ? null : buildDemo(settings)[demo]
      const heard = step ? pretend(step.voice, marks, now) : level.current
      const mouth = speak(heard, marks.talk, now)
      // Nói, tự chọn mặt khác hay đang xem thử đều tính là không còn im lặng.
      if (mouth.talking || step || expression !== chosen) activeAt = now
      chosen = expression
      const idle = settings.idleAfter > 0 && now - activeAt > settings.idleAfter * 1000
      setFrame({ now, blink, idle, rule: react(heard, marks.steps, settings.linger, now), ...mouth })
    }, FRAME_MS)
    return () => clearInterval(timer)
  }, [])

  const step = demo === null ? undefined : buildDemo(settings)[demo]
  const rule = settings.auto || step ? frame.rule : null
  // Xem thử luôn bắt đầu từ mặt bình thường, không lấy biểu cảm đang chọn.
  const face: Expression = step ? (step.face ?? rule?.face ?? 'normal') : (rule?.face ?? (settings.auto && frame.idle ? settings.idleFace : expression))
  const { now, talking, mouth, blink } = frame
  const [x, y, tilt] = motion(rule?.effect ?? (face === 'angry' ? 'shake' : 'hop'), talking, now)
  return { face, now, mouth, blink, x, y, tilt }
}
