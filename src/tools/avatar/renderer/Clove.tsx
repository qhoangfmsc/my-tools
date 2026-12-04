import { useEffect, useRef, useState } from 'react'
import { buildDemo, type DemoStep } from '../shared/demo'
import { BACKGROUNDS, type AvatarSettings, type Effect, type Expression, type Rule } from '../shared/types'
import base from './assets/base.png'
import browL from './assets/brow-l.png'
import browR from './assets/brow-r.png'
import eyeL from './assets/eye-l.png'
import eyeR from './assets/eye-r.png'
import mouthImage from './assets/mouth.png'
import { createMouth, createReaction, limits, type Mouth } from './mouth'

const INK = '#222a39'
const LINE = '#1f427a'
const INSIDE = '#8a3047'
const TONGUE = '#f2808f'
const FRAME_MS = 40

const stroke = (d: string, color = INK, width = 11) => <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />

const heart = (x: number) => <path key={x} d={`M${x} 556 C${x - 52} 524 ${x - 40} 482 ${x - 17} 486 Q${x - 4} 489 ${x} 502 Q${x + 4} 489 ${x + 17} 486 C${x + 40} 482 ${x + 52} 524 ${x} 556Z`} fill="#e0475b" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
const leftEye = <image href={eyeL} x={343} y={483} width={100} height={80} />

function Eyes({ expression, blink }: { expression: Expression; blink: boolean }) {
  if (expression === 'happy') return <>{stroke('M362 536 Q396 496 430 536')}{stroke('M590 536 Q624 496 658 536')}</>
  if (expression === 'love') return <>{[396, 625].map(heart)}</>
  if (expression === 'sleepy') return <>{stroke('M362 530 L430 530')}{stroke('M590 530 L658 530')}</>
  if (expression === 'wink') return <>{blink ? stroke('M362 522 Q396 546 432 524') : leftEye}{stroke('M590 536 Q624 496 658 536')}</>
  if (blink) return <>{stroke('M362 522 Q396 546 432 524 M368 528 L351 519')}{stroke('M590 524 Q626 546 658 522 M652 528 L669 519')}</>
  if (expression === 'surprised') {
    return <>{[396, 625].map((x) => <g key={x}><circle cx={x} cy={522} r={36} fill={INK} /><circle cx={x + 12} cy={508} r={11} fill="#fff" /><circle cx={x - 13} cy={537} r={5} fill="#fff" /></g>)}</>
  }
  return <><image href={eyeL} x={343} y={483} width={100} height={80} /><image href={eyeR} x={573} y={483} width={109} height={80} /></>
}

/** Góc và độ cao lông mày theo biểu cảm: [lệch dọc, góc nghiêng bên trái]. */
const BROWS: Record<Expression, [number, number]> = {
  normal: [0, 0], happy: [-9, -7], angry: [5, 13], surprised: [-17, -13],
  sad: [-6, -27], wink: [-4, -3], love: [-12, -10], sleepy: [4, -8]
}

/** Chi tiết phụ đi kèm biểu cảm. */
function Extras({ expression, now }: { expression: Expression; now: number }) {
  if (expression === 'angry') return stroke('M718 262 Q735 280 718 298 M762 262 Q745 280 762 298 M722 258 Q740 275 758 258 M722 302 Q740 285 758 302', '#e0475b', 9)
  if (expression === 'sad') return <path d="M368 566 q-17 26 0 35 q17 -9 0 -35Z" transform={`translate(0 ${(now / 40) % 26})`} fill="#8fd0f5" stroke={LINE} strokeWidth={5} />
  if (expression === 'sleepy') {
    return <g transform={`translate(0 ${Math.sin(now / 500) * 8})`} fill={LINE} fontWeight={800} fontFamily="sans-serif"><text x={760} y={330} fontSize={58}>Z</text><text x={815} y={275} fontSize={44}>z</text><text x={858} y={232} fontSize={32}>z</text></g>
  }
  return null
}

/** Chuyển động theo hiệu ứng: [dịch ngang, dịch dọc, nghiêng thêm]. */
function motion(effect: Effect, talking: boolean, now: number): [number, number, number] {
  if (!talking || effect === 'calm') return [0, 0, talking ? 0 : Math.sin(now / 2600) * 0.5]
  if (effect === 'jump') return [0, -Math.abs(Math.sin(now / 130)) * 30, Math.sin(now / 300) * 2]
  if (effect === 'shake') return [Math.sin(now / 26) * 8, 0, Math.sin(now / 40) * 1.2]
  return [0, -Math.abs(Math.sin(now / 120)) * 9, Math.sin(now / 430) * 1.3]
}

function Brows({ expression }: { expression: Expression }) {
  const [dy, angle] = BROWS[expression]
  return (
    <>
      <image href={browL} x={350} y={434} width={114} height={53} transform={`translate(0 ${dy}) rotate(${angle} 407 461)`} />
      <image href={browR} x={556} y={431} width={114} height={53} transform={`translate(0 ${dy}) rotate(${-angle} 613 458)`} />
    </>
  )
}

function Lips({ expression, mouth }: { expression: Expression; mouth: Mouth }) {
  if (!mouth) {
    if (expression === 'angry' || expression === 'sad') return stroke('M486 575 Q513 552 540 575', LINE, 10)
    if (expression === 'sleepy') return stroke('M494 566 L532 566', LINE, 10)
    if (expression === 'surprised') return <ellipse cx={513} cy={568} rx={13} ry={15} fill={INSIDE} stroke={LINE} strokeWidth={8} />
    return <image href={mouthImage} x={464} y={536} width={99} height={55} />
  }
  const wide = expression === 'happy' || expression === 'love' ? 1.18 : expression === 'surprised' ? 0.8 : expression === 'sad' ? 0.9 : 1
  const tall = expression === 'surprised' ? 1.2 : 1
  return (
    <g transform={`translate(513 553) scale(${wide} ${tall}) translate(-513 -553)`}>
      <path d={mouth === 1 ? 'M486 556 Q513 549 540 556 Q536 578 513 579 Q490 578 486 556Z' : 'M478 551 Q513 541 548 551 Q544 598 513 599 Q482 598 478 551Z'}
        fill={INSIDE} stroke={LINE} strokeWidth={9} strokeLinejoin="round" />
      {mouth === 2 && <ellipse cx={513} cy={585} rx={17} ry={8} fill={TONGUE} />}
    </g>
  )
}

/** Âm lượng giả cho màn xem thử, đặt đúng vùng theo các mốc đang chỉnh. */
function pretend(voice: DemoStep['voice'], { talk, steps }: ReturnType<typeof limits>, now: number): number {
  if (voice === 'silent') return 0
  const index = voice === 'talk' ? -1 : steps.findIndex((s) => s.rule.id === voice.id)
  const floor = index < 0 ? talk : steps[index]!.limit
  const ceiling = steps[index + 1]?.limit ?? floor * 1.5
  return ((floor + ceiling) / 2) * (1 + 0.02 * Math.sin(now / 70))
}

interface Props {
  settings: AvatarSettings
  /** Biểu cảm đang chọn bằng nút hoặc phím tắt. */
  expression: Expression
  demo: number | null
  level: { current: number }
}

export function Clove({ settings, expression, demo, level }: Props) {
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
  const face = step ? (step.face ?? rule?.face ?? 'normal') : (rule?.face ?? (settings.auto && frame.idle ? settings.idleFace : expression))
  const { background, scale } = settings
  const { now, talking, mouth, blink } = frame
  const breathe = Math.sin(now / 900) * 3
  const [x, y, tilt] = motion(rule?.effect ?? (face === 'angry' ? 'shake' : 'hop'), talking, now)
  const size = scale / 100

  return (
    <svg data-face={face} viewBox="-178 130 1380 776" preserveAspectRatio="xMidYMax slice" width="100%" height="100%"
      style={{ display: 'block', background: BACKGROUNDS.find((b) => b.id === background)!.color }}>
      {/* Phóng quanh đáy khung để thân luôn chạm mép dưới như người ngồi trước webcam. */}
      <g transform={`translate(512 906) scale(${size}) translate(-512 -906)`}>
        <g transform={`translate(${x} ${breathe + y + 12}) rotate(${tilt} 512 906)`}>
          <image href={base} x={0} y={0} width={1024} height={1024} />
          <Brows expression={face} />
          <Eyes expression={face} blink={blink} />
          <Lips expression={face} mouth={mouth} />
          <Extras expression={face} now={now} />
        </g>
      </g>
    </svg>
  )
}
