import { BACKGROUNDS, type Expression } from '../shared/types'
import base from './assets/base.png'
import browL from './assets/brow-l.png'
import browR from './assets/brow-r.png'
import eyeL from './assets/eye-l.png'
import eyeR from './assets/eye-r.png'
import mouthImage from './assets/mouth.png'
import type { Mouth } from './mouth'
import { useAnimation, type CharacterProps } from './useAnimation'

const INK = '#222a39'
const LINE = '#1f427a'
const INSIDE = '#8a3047'
const TONGUE = '#f2808f'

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

/** Eyebrow angle and height by expression: [vertical offset, left tilt angle]. */
const BROWS: Record<Expression, [number, number]> = {
  normal: [0, 0], happy: [-9, -7], angry: [5, 13], surprised: [-17, -13],
  sad: [-6, -27], wink: [-4, -3], love: [-12, -10], sleepy: [4, -8]
}

/** Extra details that go with the expression. */
function Extras({ expression, now }: { expression: Expression; now: number }) {
  if (expression === 'angry') return stroke('M718 262 Q735 280 718 298 M762 262 Q745 280 762 298 M722 258 Q740 275 758 258 M722 302 Q740 285 758 302', '#e0475b', 9)
  if (expression === 'sad') return <path d="M368 566 q-17 26 0 35 q17 -9 0 -35Z" transform={`translate(0 ${(now / 40) % 26})`} fill="#8fd0f5" stroke={LINE} strokeWidth={5} />
  if (expression === 'sleepy') {
    return <g transform={`translate(0 ${Math.sin(now / 500) * 8})`} fill={LINE} fontWeight={800} fontFamily="sans-serif"><text x={760} y={330} fontSize={58}>Z</text><text x={815} y={275} fontSize={44}>z</text><text x={858} y={232} fontSize={32}>z</text></g>
  }
  return null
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

export function Clove(props: CharacterProps) {
  const { face, now, mouth, blink, x, y, tilt } = useAnimation(props)
  const { background, scale } = props.settings
  const breathe = Math.sin(now / 900) * 3
  const size = scale / 100

  return (
    <svg data-face={face} viewBox="-178 130 1380 776" preserveAspectRatio="xMidYMax slice" width="100%" height="100%"
      style={{ display: 'block', background: BACKGROUNDS.find((b) => b.id === background)!.color }}>
      {/* Scale around the bottom of the frame so the body always touches the bottom edge like someone sitting before a webcam. */}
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
