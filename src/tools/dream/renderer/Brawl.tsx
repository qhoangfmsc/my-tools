/**
 * The comic fight cloud: each side throws one fist and one kick out of it, then the side on top draws the cloud over both bodies.
 * Coordinates are relative to the middle of the pair; negative x points away from the partner.
 */
import type { Look } from '../shared/types'
import { INK, line } from './ink'
import { BANG } from './Props'

type At = [number, number]

/** Lumps around an oval, each an arc bulging outward. */
const CLOUD = (() => {
  const spots = Array.from({ length: 13 }, (_, i): At => {
    const angle = (i / 13) * Math.PI * 2
    return [Math.round(Math.cos(angle) * 82), Math.round(Math.sin(angle) * 48)]
  })
  const lumps = spots.map((from, i) => {
    const to = spots[(i + 1) % spots.length]!
    const r = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.6)
    return `A${r} ${r} 0 0 1 ${to}`
  })
  return `M${spots[0]}${lumps.join('')}Z`
})()

/** Where each side's fist and foot come out: the path from inside the cloud and the end of it, so the two sides never mirror each other. */
const FLAIL: { arm: { d: string; end: At; turn: number }; leg: { d: string; end: At; turn: number } }[] = [
  { arm: { d: 'M-50 -12Q-80 -18 -94 -46', end: [-96, -52], turn: -115 }, leg: { d: 'M-50 20Q-72 46 -96 40', end: [-98, 39], turn: 0 } },
  { arm: { d: 'M-50 20Q-68 46 -90 44', end: [-96, 44], turn: 180 }, leg: { d: 'M-50 -6Q-80 -28 -100 -20', end: [-102, -19], turn: 25 } }
]

const limb = (d: string, color: string, width: number) => (
  <>
    <path d={d} fill="none" stroke={INK} strokeWidth={width + 4} strokeLinecap="round" />
    <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
  </>
)

function Flail({ side, look }: { side: 0 | 1; look?: Look }) {
  const { arm, leg } = FLAIL[side]!
  return (
    <>
      <g className="dm-limb">
        {limb(arm.d, look?.topColor ?? '#7a86a8', 12)}
        <g transform={`translate(${arm.end}) rotate(${arm.turn})`}>
          <path d="M-6 -8Q9 -12 11 -2Q13 9 2 10Q-8 10 -7 0Z" fill={look?.skin ?? '#f6d3b8'} {...line} />
          <path d="M3 -7q6 1 6 4M4 -1q6 0 7 2M3 5q5 0 6 1" fill="none" {...line} strokeWidth={1.4} />
        </g>
      </g>
      <g className="dm-limb" style={{ animationDelay: '-0.25s' }}>
        {limb(leg.d, look?.bottomColor ?? '#3b4256', 14)}
        <g transform={`translate(${leg.end}) rotate(${leg.turn})`}>
          <path d="M5 -9Q-4 -12 -8 -6Q-19 -4 -19 4Q-18 10 -8 9L6 8Q10 0 5 -9Z" fill={look?.shoeColor ?? '#c9503f'} {...line} />
          <path d="M-18 5L7 4" fill="none" stroke="#fff" strokeWidth={2.4} />
        </g>
      </g>
    </>
  )
}

const bang = (x: number, y: number, size: number, color: string) => <path d={BANG} transform={`translate(${x} ${y}) scale(${size})`} fill={color} {...line} />
const star = (x: number, y: number) => <path d={`M${x} ${y - 11}l3 7l8 1l-6 5l2 8l-7 -4l-7 4l2 -8l-6 -5l8 -1Z`} fill="#ffe066" {...line} strokeWidth={1.6} />
const CROSS = <path d="M-4 -82q0 7 -7 7M4 -82q0 7 7 7M-4 -62q0 -7 -7 -7M4 -62q0 -7 7 -7" fill="none" stroke="#e5383b" strokeWidth={3.6} strokeLinecap="round" />

/** Bangs, stars and an anger mark: each pops on its own beat, in its own group so it grows from its own middle. */
const POWS = [bang(-30, -6, 1, '#ffd23f'), bang(34, 16, 0.8, '#ff8a3d'), bang(2, -112, 0.9, '#ffd23f'), star(-104, -82), star(108, 44), star(102, -66), CROSS]

function Cloud() {
  return (
    <>
      <g className="dm-cloud">
        <path d={CLOUD} fill="#f5eee0" {...line} strokeWidth={2.6} />
        <path d="M-70 14Q-52 46 -12 40Q12 50 44 36Q66 32 74 10Q70 38 40 46Q8 58 -26 48Q-62 42 -70 14Z" fill="#ddd0b8" />
        <path d="M-58 -8q4 -18 22 -14q12 4 6 14q-6 8 -12 2M20 -30q18 -8 28 6q6 12 -6 16q-10 2 -9 -7M-22 22q14 -12 28 -2q8 8 -1 14q-9 4 -11 -4M48 14q10 -8 18 0" fill="none" {...line} />
      </g>
      {POWS.map((shape, i) => <g key={i} className="dm-pow" style={{ animationDelay: `${-((i * 5) % 7) * 0.17}s` }}>{shape}</g>)}
      <g className="dm-limb" fill="#f5eee0" {...line}>
        <circle cx={-108} cy={14} r={7} />
        <circle cx={104} cy={-22} r={9} />
        <circle cx={117} cy={-4} r={4} />
      </g>
      <path className="dm-limb" d="M-104 54l14 -5M-88 62l8 -9M90 56l14 8M96 20l18 2" fill="none" {...line} strokeWidth={2.8} />
    </>
  )
}

/** `x`, `y` is the middle of the pair as seen from this side; `wide` and `tall` fit the cloud to the two bodies. */
export function Brawl({ x, y, wide, tall, side, look }: { x: number; y: number; wide: number; tall: number; side: 0 | 1; look?: Look }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${wide} ${tall})`}>
      <Flail side={side} look={look} />
      {side === 1 && <Cloud />}
    </g>
  )
}
