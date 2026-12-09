import { useEffect, useRef, useState } from 'react'
import { buildDemo, type DemoStep } from '../shared/demo'
import type { AvatarSettings, Effect, Expression, Rule } from '../shared/types'
import { createMouth, createReaction, limits, type Mouth } from './mouth'

const FRAME_MS = 40

/** Every character receives the same set of information. */
export interface CharacterProps {
  settings: AvatarSettings
  /** The expression chosen by button or shortcut. */
  expression: Expression
  demo: number | null
  level: { current: number }
}

/** Motion by effect: [shift horizontal, shift vertical, extra tilt]. */
function motion(effect: Effect, talking: boolean, now: number): [number, number, number] {
  if (!talking || effect === 'calm') return [0, 0, talking ? 0 : Math.sin(now / 2600) * 0.5]
  if (effect === 'jump') return [0, -Math.abs(Math.sin(now / 130)) * 30, Math.sin(now / 300) * 2]
  if (effect === 'shake') return [Math.sin(now / 26) * 8, 0, Math.sin(now / 40) * 1.2]
  return [0, -Math.abs(Math.sin(now / 120)) * 9, Math.sin(now / 430) * 1.3]
}

/** Fake volume for the preview, placed in the right zone for the marks being tuned. */
function pretend(voice: DemoStep['voice'], { talk, steps }: ReturnType<typeof limits>, now: number): number {
  if (voice === 'silent') return 0
  const index = voice === 'talk' ? -1 : steps.findIndex((s) => s.rule.id === voice.id)
  const floor = index < 0 ? talk : steps[index]!.limit
  const ceiling = steps[index + 1]?.limit ?? floor * 1.5
  return ((floor + ceiling) / 2) * (1 + 0.02 * Math.sin(now / 70))
}

/** The shared "acting" part of every character: listen to the voice, move the mouth, blink, change expression and motion. */
export function useAnimation({ settings, expression, demo, level }: CharacterProps) {
  const [frame, setFrame] = useState({ now: 0, talking: false, mouth: 0 as Mouth, blink: false, rule: null as Rule | null, idle: false })
  const latest = useRef({ settings, demo, expression })
  latest.current = { settings, demo, expression }

  // Its own timer instead of requestAnimationFrame: keeps running steadily when the window is covered.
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
      // Speaking, auto-picking another face, or previewing all count as no longer silent.
      if (mouth.talking || step || expression !== chosen) activeAt = now
      chosen = expression
      const idle = settings.idleAfter > 0 && now - activeAt > settings.idleAfter * 1000
      setFrame({ now, blink, idle, rule: react(heard, marks.steps, settings.linger, now), ...mouth })
    }, FRAME_MS)
    return () => clearInterval(timer)
  }, [])

  const step = demo === null ? undefined : buildDemo(settings)[demo]
  const rule = settings.auto || step ? frame.rule : null
  // The preview always starts from the normal face, not the currently chosen expression.
  const face: Expression = step ? (step.face ?? rule?.face ?? 'normal') : (rule?.face ?? (settings.auto && frame.idle ? settings.idleFace : expression))
  const { now, talking, mouth, blink } = frame
  const [x, y, tilt] = motion(rule?.effect ?? (face === 'angry' ? 'shake' : 'hop'), talking, now)
  return { face, now, mouth, blink, x, y, tilt }
}
