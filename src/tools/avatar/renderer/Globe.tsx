import { LAND_PATHS } from '../../../core/shared/globe'
import { BACKGROUNDS, type Expression } from '../shared/types'
import type { Mouth } from './mouth'
import { useAnimation, type CharacterProps } from './useAnimation'

const INK = '#222a39'
const INSIDE = '#7a2f45'
const TONGUE = '#ff8fa8'

const stroke = (d: string, color = INK, width = 14) => <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />

/** The sphere: ocean, slowly rotating continents, white rim and a highlight streak. */
function Body({ now }: { now: number }) {
  const turn = (now / 60) % 200
  return (
    <g transform="translate(512 540) scale(4.4) translate(-110 -100)">
      <defs>
        <clipPath id="globe-ball"><circle cx="110" cy="100" r="68" /></clipPath>
        <radialGradient id="globe-sea" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#aee3ff" /><stop offset="1" stopColor="#3f8ae0" /></radialGradient>
      </defs>
      <circle cx="110" cy="100" r="68" fill="url(#globe-sea)" />
      <g clipPath="url(#globe-ball)">
        <g transform={`translate(${-turn} 0)`} fill="#8fdc8f">
          {[20, 220].map((x) => <g key={x} transform={`translate(${x} 0)`}>{LAND_PATHS.map((d) => <path key={d} d={d} />)}</g>)}
        </g>
      </g>
      <circle cx="110" cy="100" r="68" fill="none" stroke="#fff" strokeWidth="3" />
      <ellipse cx="82" cy="60" rx="17" ry="9" fill="#fff" opacity="0.5" transform="rotate(-35 82 60)" />
    </g>
  )
}

const heart = (x: number) => <path key={x} d={`M${x} 566 C${x - 62} 528 ${x - 48} 478 ${x - 20} 482 Q${x - 5} 486 ${x} 501 Q${x + 5} 486 ${x + 20} 482 C${x + 48} 478 ${x + 62} 528 ${x} 566Z`} fill="#e0475b" stroke={INK} strokeWidth={8} strokeLinejoin="round" />

/** Round sparkling eyes. */
const eye = (x: number, r = 1) => (
  <g key={x}>
    <ellipse cx={x} cy={522} rx={34 * r} ry={43 * r} fill={INK} />
    <circle cx={x + 13} cy={505} r={14} fill="#fff" />
    <circle cx={x - 12} cy={541} r={6} fill="#fff" />
  </g>
)
const smileEye = (x: number) => stroke(`M${x - 36} 538 Q${x} 490 ${x + 36} 538`)
const closedEye = (x: number) => stroke(`M${x - 36} 522 Q${x} 550 ${x + 36} 522`)

function Eyes({ expression, blink }: { expression: Expression; blink: boolean }) {
  if (expression === 'happy') return <>{smileEye(396)}{smileEye(628)}</>
  if (expression === 'love') return <>{[396, 628].map(heart)}</>
  if (expression === 'sleepy') return <>{stroke('M360 530 L432 530')}{stroke('M592 530 L664 530')}</>
  if (expression === 'wink') return <>{blink ? closedEye(396) : eye(396)}{smileEye(628)}</>
  if (blink) return <>{closedEye(396)}{closedEye(628)}</>
  return <>{[396, 628].map((x) => eye(x, expression === 'surprised' ? 1.15 : 1))}</>
}

/** Eyebrows only show for the expressions that need them: [vertical offset, left tilt angle]. */
const BROWS: Partial<Record<Expression, [number, number]>> = { angry: [8, 18], surprised: [-26, -10], sad: [-4, -24] }

function Brows({ expression }: { expression: Expression }) {
  const brow = BROWS[expression]
  if (!brow) return null
  const [dy, angle] = brow
  return (
    <>
      {[396, 628].map((x) => (
        <g key={x} transform={`translate(0 ${dy}) rotate(${x < 512 ? angle : -angle} ${x} 452)`}>{stroke(`M${x - 32} 456 Q${x} 442 ${x + 32} 456`)}</g>
      ))}
    </>
  )
}

/** Extra details that go with the expression. */
function Extras({ expression, now }: { expression: Expression; now: number }) {
  if (expression === 'angry') return stroke('M698 322 Q718 344 698 366 M752 322 Q732 344 752 366 M703 317 Q725 337 747 317 M703 371 Q725 351 747 371', '#e0475b', 11)
  if (expression === 'sad') return <path d="M368 570 q-20 30 0 42 q20 -12 0 -42Z" transform={`translate(0 ${(now / 40) % 30})`} fill="#dff3ff" stroke={INK} strokeWidth={6} />
  if (expression === 'sleepy') {
    return <g transform={`translate(0 ${Math.sin(now / 500) * 8})`} fill={INK} fontWeight={800} fontFamily="sans-serif"><text x={790} y={350} fontSize={66}>Z</text><text x={850} y={290} fontSize={50}>z</text><text x={898} y={245} fontSize={36}>z</text></g>
  }
  return null
}

function Lips({ expression, mouth }: { expression: Expression; mouth: Mouth }) {
  if (!mouth) {
    if (expression === 'angry' || expression === 'sad') return stroke('M476 606 Q512 576 548 606')
    if (expression === 'sleepy') return stroke('M488 596 L536 596')
    if (expression === 'surprised') return <ellipse cx={512} cy={602} rx={20} ry={24} fill={INSIDE} stroke={INK} strokeWidth={10} />
    return stroke('M470 584 Q512 626 554 584')
  }
  const wide = expression === 'happy' || expression === 'love' ? 1.18 : expression === 'surprised' ? 0.8 : expression === 'sad' ? 0.9 : 1
  const tall = expression === 'surprised' ? 1.2 : 1
  return (
    <g transform={`translate(512 580) scale(${wide} ${tall}) translate(-512 -580)`}>
      <path d={mouth === 1 ? 'M470 584 Q512 574 554 584 Q548 616 512 618 Q476 616 470 584Z' : 'M458 578 Q512 562 566 578 Q560 650 512 652 Q464 650 458 578Z'}
        fill={INSIDE} stroke={INK} strokeWidth={10} strokeLinejoin="round" />
      {mouth === 2 && <ellipse cx={512} cy={630} rx={28} ry={14} fill={TONGUE} />}
    </g>
  )
}

export function Globe(props: CharacterProps) {
  const { face, now, mouth, blink, x, y, tilt } = useAnimation(props)
  const { background, scale } = props.settings
  const breathe = Math.sin(now / 900) * 5
  const size = scale / 100

  return (
    <svg data-face={face} viewBox="-178 130 1380 776" preserveAspectRatio="xMidYMax slice" width="100%" height="100%"
      style={{ display: 'block', background: BACKGROUNDS.find((b) => b.id === background)!.color }}>
      {/* Scale around the bottom of the frame so Globe always stands near the bottom edge. */}
      <g transform={`translate(512 906) scale(${size}) translate(-512 -906)`}>
        <g transform={`translate(${x} ${breathe + y}) rotate(${tilt} 512 840)`}>
          <Body now={now} />
          <g fill="#ff8fb1" opacity={0.75}><ellipse cx={336} cy={598} rx={44} ry={27} /><ellipse cx={688} cy={598} rx={44} ry={27} /></g>
          <Brows expression={face} />
          <Eyes expression={face} blink={blink} />
          <Lips expression={face} mouth={mouth} />
          <Extras expression={face} now={now} />
        </g>
      </g>
    </svg>
  )
}
