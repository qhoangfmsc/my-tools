/** What an interaction adds to the two characters: a thing in the hand and the small effect where they meet. */
import type { Actor, Look } from '../shared/types'
import { Brawl } from './Brawl'
import { buildOf } from './body'
import { INK, line } from './ink'
import { PAIRS, TALL, type PairAct } from './pairs'
import { BANG, HeldProp } from './Props'

export function PairHeld({ act, side, hand }: { act: PairAct; side?: 0 | 1; hand: [number, number] }) {
  if (act === 'toast') return <HeldProp act="drink" hand={hand} />
  if (act !== 'give' || side !== 0) return null
  const [x, y] = [hand[0] + 4, hand[1] - 8]
  return (
    <g>
      <path d={`M${x - 11} ${y - 9}H${x + 11}V${y + 10}H${x - 11}Z`} fill="#ff6f91" {...line} />
      <path d={`M${x - 2.5} ${y - 9}h5v19h-5Z`} fill="#ffe066" />
      <path d={`M${x} ${y - 9}q-12 -12 -10 -1q4 4 10 1q12 -12 10 -1q-4 4 -10 1`} fill="#ffe066" {...line} strokeWidth={1.4} />
    </g>
  )
}

const heart = (x: number, y: number, s: number) => <path key={x} d={`M${x} ${y}c${-s * 2} ${-s * 1.4} ${-s * 0.4} ${-s * 3} 0 ${-s * 1.5}c${s * 0.4} ${-s * 1.5} ${s * 2} ${s * 0.1} 0 ${s * 1.5}Z`} fill="#ff5d7e" {...line} strokeWidth={1.4} />
const sparkle = (x: number, y: number) => <path d={`M${x} ${y - 16}q2 9 9 11q-7 2 -9 11q-2 -9 -9 -11q7 -2 9 -11Z`} fill="#ffe066" {...line} strokeWidth={1.4} />

/**
 * Drawn once per pair, by the side on top, at the point where the two meet; an argument marks both heads.
 * Shapes only, no text, because either character may be flipped.
 */
export function PairFx({ act, at, look }: { act: PairAct; at: NonNullable<Actor['pair']>; look?: Look }) {
  const pair = PAIRS[act]
  if (act === 'argue') return <path className="dm-fx" d="M18 -204q7 2 9 9M40 -195q-7 2 -9 9M27 -172q-2 -7 -9 -9M18 -186q7 -2 9 -9" fill="none" stroke="#e5383b" strokeWidth={4} strokeLinecap="round" />
  // The meeting point seen from this side; side by side it lies behind the second one instead of ahead.
  const wide = look ? buildOf(look).wide : 1
  const tall = at.lift * (look ? (TALL[look.height] ?? 1) : 1)
  const x = pair.meet[0] * wide * (pair.abreast ? -1 : 1)
  const y = pair.meet[1] * tall
  // Both sides throw their own fist and foot, so this one is not limited to the side on top.
  if (act === 'brawl') return <Brawl x={x} y={y} wide={wide} tall={tall} side={at.side} look={look} />
  if (at.side !== (pair.top ?? 1)) return null
  switch (act) {
    case 'high-five':
      return <path className="dm-fx" d={BANG} transform={`translate(${x} ${y - 6})`} fill="#ffd23f" {...line} />
    case 'toast':
      return <g className="dm-fx">{sparkle(x, y - 14)}</g>
    case 'give':
      return <g className="dm-fx">{sparkle(x, y - 30)}</g>
    case 'handshake':
      return <path className="dm-fx" d={`M${x - 16} ${y - 14}l-6 -8M${x} ${y - 18}v-10M${x + 16} ${y - 14}l6 -8`} fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
    case 'hold-hands':
      return <g className="dm-fx">{heart(x, y - 130, 6)}</g>
    case 'embrace':
      return <g className="dm-fx">{[heart(x - 22, y - 112, 5), heart(x + 16, y - 124, 7)]}</g>
    default:
      return null
  }
}
