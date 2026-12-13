/**
 * Interactions between two characters: what each side does, and how the app stands the two of them so their hands meet.
 * The story only says both do the same thing; the first one listed is the one doing it, the second the one receiving.
 */
import { PAIR_ACTS, type Actor, type Limbs, type Look } from '../shared/types'
import { buildOf } from './body'

export type PairAct = (typeof PAIR_ACTS)[number]

export interface Side {
  arms: Limbs
  pose?: Actor['pose']
  /** How far the face turns toward the partner. */
  turn: number
  /** The right hand points a finger. */
  point?: boolean
}

interface Pair {
  sides: [Side, Side]
  /** Where the hands meet, on a character 200 tall: how far ahead of the feet, and how high. The two stand twice `x` apart. */
  meet: [number, number]
  /** Shoulder to shoulder, both facing the reader, instead of face to face. */
  abreast?: boolean
  /** The side drawn last, over the other one. */
  top?: 0 | 1
  /** Only the heads show above a dust cloud: both are drawn at one height and nothing below the neck. */
  buried?: boolean
  /** The height follows the receiving side (a head is patted where it is), not the average of the two. */
  onTaker?: boolean
}

const DOWN: Limbs = [[[-27, -80], [-28, -60]], [[27, -80], [28, -60]]]
/** The left arm hangs, the right one does the gesture. */
const right = (elbow: [number, number], hand: [number, number]): Limbs => [DOWN[0], [elbow, hand]]
const both = (side: Side): [Side, Side] => [side, side]

export const PAIRS: Record<PairAct, Pair> = {
  'high-five': { meet: [54, -122], sides: both({ arms: right([42, -98], [54, -122]), turn: 8 }) },
  'handshake': { meet: [54, -76], sides: both({ arms: right([34, -76], [54, -76]), turn: 8 }) },
  'toast': { meet: [59, -96], sides: both({ arms: right([36, -80], [50, -94]), turn: 8 }) },
  'hold-hands': {
    meet: [50, -66], abreast: true,
    sides: [{ arms: right([33, -79], [50, -66]), turn: 6 }, { arms: [[[-33, -79], [-50, -66]], DOWN[1]], turn: -6 }]
  },
  'embrace': { meet: [36, -84], sides: both({ arms: [[[14, -74], [44, -80]], [[40, -92], [60, -88]]], turn: 9 }) },
  'pat-head': {
    meet: [48, -146], top: 0, onTaker: true,
    sides: [{ arms: right([44, -114], [58, -146]), turn: 7 }, { arms: [[[-26, -74], [-10, -58]], [[26, -74], [10, -58]]], pose: 'sit-floor', turn: 3 }]
  },
  'give': {
    meet: [54, -80], top: 0,
    sides: [{ arms: right([34, -76], [54, -80]), turn: 8 }, { arms: [[[4, -70], [40, -74]], [[36, -76], [54, -76]]], turn: 8 }]
  },
  'argue': { meet: [64, -100], sides: both({ arms: [[[-34, -80], [-20, -66]], [[34, -94], [54, -104]]], turn: 10, point: true }) },
  'brawl': { meet: [54, -56], buried: true, sides: both({ arms: DOWN, turn: 8 }) }
}

export const isPair = (act: Actor['act']): act is PairAct => !!act && (PAIR_ACTS as readonly string[]).includes(act)

type Limb = Limbs[number]

/** What one side of an interaction does, its gesture raised or lowered to meet the partner's hand. */
export function sideOf(act: PairAct, at: Actor['pair']): Side {
  const side = PAIRS[act].sides[at?.side ?? 0]
  const shift = PAIRS[act].meet[1] * ((at?.lift ?? 1) - 1)
  const raise = (limb: Limb, rest: Limb): Limb => (limb === rest ? limb : [[limb[0][0], limb[0][1] + shift / 2], [limb[1][0], limb[1][1] + shift]])
  return { ...side, arms: [raise(side.arms[0], DOWN[0]), raise(side.arms[1], DOWN[1])] }
}

export const TALL: Record<Look['height'], number> = { short: 0.86, medium: 1, tall: 1.17 }
/** Size of a character on each axis: its height in the frame, then its height and build options. Photo characters have neither. */
const size = (actor: Actor, look?: Look) => ({
  wide: (actor.h / 200) * (look ? buildOf(look).wide : 1),
  tall: (actor.h / 200) * (look ? (TALL[look.height] ?? 1) : 1)
})

/** Stands the two of an interaction together around the middle of where the story put them. */
function join(first: Actor, second: Actor, looks: (who: string) => Look | undefined): [Actor, Actor] {
  const pair = PAIRS[first.act as PairAct]
  const other = { ...second, h: second.h || first.h }
  const a = size(first, looks(first.who))
  const b = size(other, looks(other.who))
  const gap = pair.meet[0] * (a.wide + b.wide)
  const middle = (first.x + other.x) / 2
  const onLeft = first.x <= other.x
  // Hands meet at one height even when one of the two is taller.
  const meet = pair.onTaker ? b.tall : (a.tall + b.tall) / 2
  const place = (actor: Actor, side: 0 | 1, own: { tall: number }): Actor => {
    // Side by side, the doer's right hand takes the other's left hand, so the doer is always on the left.
    const left = (side === 0) === (pair.abreast || onLeft)
    return {
      ...actor,
      x: middle + (left ? -gap : gap) / 2,
      y: first.y,
      out: first.out,
      flip: !pair.abreast && !left,
      pose: pair.sides[side].pose ?? 'stand',
      pair: { side, lift: Math.min(1.3, Math.max(0.75, meet / own.tall)) }
    }
  }
  return [place(first, 0, a), place(other, 1, b)]
}

/**
 * Matches actors doing the same interaction two by two and places them; one without a partner just stands.
 * The order can change so the side meant to be on top is drawn last.
 */
export function pairUp(actors: Actor[], looks: (who: string) => Look | undefined): Actor[] {
  const done: Actor[] = []
  const waiting = new Map<PairAct, Actor>()
  for (const actor of actors) {
    if (!isPair(actor.act)) {
      done.push(actor)
      continue
    }
    const first = waiting.get(actor.act)
    if (!first) {
      waiting.set(actor.act, actor)
      continue
    }
    waiting.delete(actor.act)
    const [doer, taker] = join(first, actor, looks)
    done.push(...(PAIRS[actor.act].top === 0 ? [taker, doer] : [doer, taker]))
  }
  return [...done, ...[...waiting.values()].map(({ act: _, ...alone }) => alone)]
}
