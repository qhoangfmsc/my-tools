/** Arms and legs of the hand-built character, with sleeves, trouser legs, shoes, muscle lines and tattoos. */
import { SETS, type Look } from '../shared/types'
import { along, armWidths, between, buildOf, legWidths, limbPoints, tube, type P } from './body'
import { Cuff, pantsOf, PantsDetail } from './Bottoms'
import { line, TATTOO, tint } from './ink'
import type { Dressed } from './outfit'
import { Shoe } from './Shoes'
import { STEEL } from './Costume'

/** The knight's layered shoulder plate. */
function Pauldron({ shoulder, elbow, side }: { shoulder: P; elbow: P; side: -1 | 1 }) {
  const [x, y] = shoulder
  const angle = (Math.atan2(elbow[1] - y, elbow[0] - x) * 180) / Math.PI - 90
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${side} 1)`}>
      <path d="M-9 2Q-9 -9 1 -9Q11 -8 10 4Q4 8 -9 2Z" fill={STEEL} {...line} strokeWidth={1.6} />
      <path d="M-8 6Q1 11 10 8L9 13Q1 15 -7 10Z" fill={tint(STEEL, -0.12)} {...line} strokeWidth={1.4} />
      <path d="M-5 -4Q1 -8 6 -4" fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
    </g>
  )
}


const LONG_SLEEVE: Look['top'][] = ['jacket', 'hoodie', 'cloak', 'shirt', 'korean', 'vest', 'sporty', 'cardigan', 'blazer-bra', 'ao-dai', 'sweater', 'assassin', 'samurai', 'kimono', 'renaissance', 'knight', 'imperial']
/** Robes with wide hanging sleeves. */
const WIDE_SLEEVE: Look['top'][] = ['samurai', 'kimono', 'imperial']
const SLEEVELESS: Look['top'][] = [...SETS.filter((x) => !LONG_SLEEVE.includes(x)), 'tank', 'gym', 'bra', 'bikini', 'deep-v', 'shirtless', 'tattoo', 'tube', 'halter', 'corset', 'micro-bikini']
const HAND: Record<Look['build'], number> = { slim: 0.92, medium: 1, stocky: 1.1, muscular: 1.15, elderly: 0.94, athletic: 1.15, lean: 1, curvy: 0.95, model: 0.92 }

function Hand({ at, from, look }: { at: P; from: P; look: Look }) {
  const angle = (Math.atan2(at[1] - from[1], at[0] - from[0]) * 180) / Math.PI
  return (
    <g transform={`translate(${at}) rotate(${angle}) scale(${HAND[look.build] ?? 1})`}>
      <path d="M-3 -4.5C3 -7 9 -4 9 0.5C9 5 3 6.5 -3 4.5Z" fill={look.skin} {...line} strokeWidth={1.7} />
      <path d="M0 -4.5Q2 -9 5 -8Q6 -5 3 -3.5" fill={look.skin} {...line} strokeWidth={1.5} />
    </g>
  )
}

/** A curve beside a limb segment from `t0` to `t1`, bowing out to `bow` at its middle; offsets are sideways from the bone. */
const curve = (a: P, b: P, [t0, o0]: [number, number], [tm, om]: [number, number], [t1, o1]: [number, number]) =>
  `M${along(a, b, t0, o0)}Q${along(a, b, tm, om)} ${along(a, b, t1, o1)}`

/** Shoulder cap, biceps and forearm lines of a muscular arm, only where skin shows. */
function ArmMuscle({ shoulder, elbow, hand, w, upper, fore, color, opacity }: { shoulder: P; elbow: P; hand: P; w: number[]; upper: boolean; fore: boolean; color: string; opacity: number }) {
  const d = [
    upper && curve(shoulder, elbow, [0.3, -w[1]! * 0.5], [0.4, 0], [0.3, w[1]! * 0.5]),
    upper && curve(shoulder, elbow, [0.42, w[1]! * 0.12], [0.64, w[1]! * 0.42], [0.88, w[1]! * 0.1]),
    fore && curve(elbow, hand, [0.08, -w[3]! * 0.15], [0.32, -w[3]! * 0.44], [0.7, -w[3]! * 0.14])
  ].filter(Boolean).join('')
  return <path d={d} fill="none" stroke={color} strokeWidth={1.2} strokeLinecap="round" opacity={opacity} />
}

/** Tribal strokes down the upper arm and a rose with a band on the forearm. */
function ArmTattoo({ shoulder, elbow, hand, w, upper }: { shoulder: P; elbow: P; hand: P; w: number[]; upper: boolean }) {
  const half = w[1]! * 0.36
  const thorns = [0.3, 0.42, 0.54, 0.66].map((t) => curve(shoulder, elbow, [t, -half], [t + 0.07, 0], [t + 0.14, half])).join('')
  const band = (a: P, b: P, t: number, r: number) => `M${along(a, b, t, -r)}L${along(a, b, t, r)}`
  const rose = along(elbow, hand, 0.42, 0)
  return (
    <g fill="none" stroke={TATTOO} strokeLinecap="round" opacity={0.85}>
      {upper && <path d={`${band(shoulder, elbow, 0.2, w[0]! * 0.46)}${band(shoulder, elbow, 0.25, w[0]! * 0.46)}${thorns}`} strokeWidth={1.5} />}
      <circle cx={rose[0]} cy={rose[1]} r={2.4} strokeWidth={1.3} />
      <path d={`M${rose[0] - 1.2} ${rose[1]}q1.2 -1.4 2.4 0${curve(elbow, hand, [0.52, 0], [0.6, w[3]! * 0.3], [0.66, 0])}${band(elbow, hand, 0.82, w[4]! * 0.48)}`} strokeWidth={1.2} />
    </g>
  )
}

export function Arm({ side, elbow, hand, look, pointing }: { side: -1 | 1; elbow: P; hand: P; look: Dressed; pointing?: boolean }) {
  const { tone } = buildOf(look)
  const strong = tone > 0
  const shoulder: P = [side * (tone >= 1 ? 16 : 15), -96]
  const skin = armWidths(look)
  const longSleeve = LONG_SLEEVE.includes(look.top)
  const sleeveless = SLEEVELESS.includes(look.top)
  const knight = look.top === 'knight'
  const color = look.top === 'korean' ? '#f6f3ee' : knight ? STEEL : look.topColor
  const wideSleeve = WIDE_SLEEVE.includes(look.top)
  // Sleeves follow the arm underneath, so muscle (or a thin old arm) still reads through the cloth.
  const room = (i: number, min: number) => Math.max(min, skin[i]! + 3.5)
  const sleeve = longSleeve
    ? tube([shoulder, between(shoulder, elbow, 0.45), elbow, between(elbow, hand, 0.36), between(elbow, hand, 0.72)], [room(0, 13), room(1, 12), room(2, 11), room(3, 10.5), look.top === 'cloak' ? 15 : room(3, 10)].map((w, i) => (wideSleeve ? w + i * 2.6 : w)))
    : look.top === 'off-shoulder'
      // Puffed sleeves starting below the bare shoulder.
      ? tube([between(shoulder, elbow, 0.3), between(shoulder, elbow, 0.6), between(shoulder, elbow, 0.92)], [room(1, 13), room(1, 15), room(2, 12)])
      : tube([shoulder, between(shoulder, elbow, 0.45), between(shoulder, elbow, 0.82)], [room(0, 13), room(1, 12.5), room(1, 11.5) - 0.5])
  const shade = tint(look.skin, -0.3)
  const inked = look.top === 'tattoo' || look.top === 'boss'
  return (
    <g>
      <path d={tube(limbPoints(shoulder, elbow, hand), skin)} fill={look.skin} {...line} />
      {strong && !longSleeve && <ArmMuscle shoulder={shoulder} elbow={elbow} hand={hand} w={skin} upper={sleeveless} fore color={shade} opacity={tone} />}
      {inked && <ArmTattoo shoulder={shoulder} elbow={elbow} hand={hand} w={skin} upper={sleeveless} />}
      <Hand at={hand} from={elbow} look={look} />
      {pointing && <path d={tube([hand, between(elbow, hand, 1.55)], [4.5, 3.5])} fill={look.skin} {...line} strokeWidth={1.5} />}
      {!sleeveless && <path d={sleeve} fill={color} {...line} />}
      {knight && <Pauldron shoulder={shoulder} elbow={elbow} side={side} />}
      {look.top === 'sporty' && <path d={`M${shoulder}L${elbow}L${between(elbow, hand, 0.72)}`} fill="none" stroke="#fff" strokeWidth={2.4} />}
      {look.top === 'dress' && <ellipse cx={side * 18} cy={-94} rx={8} ry={7} fill={look.topColor} {...line} />}
    </g>
  )
}

/** Thigh sweep, the teardrop above the knee and the calf of a muscular leg. */
function LegMuscle({ hip, knee, ankle, w, thigh, color, opacity }: { hip: P; knee: P; ankle: P; w: number[]; thigh: boolean; color: string; opacity: number }) {
  const d = [
    thigh && curve(hip, knee, [0.25, w[1]! * 0.3], [0.6, w[1]! * 0.46], [0.86, w[1]! * 0.18]),
    thigh && curve(hip, knee, [0.55, -w[1]! * 0.08], [0.82, -w[1]! * 0.4], [0.97, -w[1]! * 0.08]),
    curve(knee, ankle, [0.12, w[3]! * 0.28], [0.3, w[3]! * 0.5], [0.62, w[3]! * 0.2])
  ].filter(Boolean).join('')
  return <path d={d} fill="none" stroke={color} strokeWidth={1.2} strokeLinecap="round" opacity={opacity} />
}

export function Leg({ side, knee, ankle, look }: { side: -1 | 1; knee: P; ankle: P; look: Dressed }) {
  const hip: P = [side * 9, -60]
  const skin = legWidths(look)
  const pants = pantsOf(look, hip, knee, ankle)
  const full = pants !== null && pants.points.length === 5
  const shin = (Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) * 180) / Math.PI - 90
  const { tone } = buildOf(look)
  const strong = tone > 0
  const tights = look.bottom === 'leggings' && full
  const thighBoots = look.shoes === 'thigh-boots'
  return (
    <g>
      {!full && <path d={tube(limbPoints(hip, knee, ankle), skin)} fill={look.skin} {...line} />}
      {strong && !full && <LegMuscle hip={hip} knee={knee} ankle={ankle} w={skin} thigh={!pants} color={tint(look.skin, -0.3)} opacity={tone} />}
      {look.build === 'elderly' && !full && <path d={curve(knee, ankle, [0.02, -skin[2]! * 0.3], [0.12, 0], [0.02, skin[2]! * 0.3])} fill="none" stroke={tint(look.skin, -0.3)} strokeWidth={1.1} strokeLinecap="round" />}
      {thighBoots && <path d={tube([between(hip, knee, 0.28), knee, between(knee, ankle, 0.5), ankle], [skin[1]! + 2, skin[2]! + 1.6, skin[3]! + 1.6, skin[4]! + 1.6])} fill={look.shoeColor ?? '#1f1d24'} {...line} />}
      {thighBoots && <path d={`M${along(hip, knee, 0.33, -skin[1]! / 2 - 1)}Q${along(hip, knee, 0.36, 0)} ${along(hip, knee, 0.33, skin[1]! / 2 + 1)}`} fill="none" stroke={tint(look.shoeColor ?? '#1f1d24', 0.4)} strokeWidth={1.2} />}
      <g transform={`translate(${ankle}) rotate(${shin}) scale(${side} 1)`}><Shoe look={look} /></g>
      {pants && <path d={pants.d} fill={look.bottomColor} {...line} />}
      {pants && <PantsDetail look={look} side={side} hip={hip} knee={knee} ankle={ankle} />}
      <Cuff look={look} knee={knee} ankle={ankle} />
      {strong && tights && <LegMuscle hip={hip} knee={knee} ankle={ankle} w={skin} thigh color={tint(look.bottomColor, -0.35)} opacity={tone} />}
    </g>
  )
}

/** A walking stick held in the hand, reaching the ground. */
export function Cane({ hand }: { hand: P }) {
  const [x, y] = hand
  return (
    <g fill="none" strokeLinecap="round">
      <path d={`M${x + 1} ${y - 3}L${x + 7} 1M${x - 4} ${y - 2}Q${x - 4} ${y - 9} ${x + 1} ${y - 8}Q${x + 3} ${y - 7} ${x + 1} ${y - 3}`} stroke="#2a1c2e" strokeWidth={4.6} />
      <path d={`M${x + 1} ${y - 3}L${x + 7} 1M${x - 4} ${y - 2}Q${x - 4} ${y - 9} ${x + 1} ${y - 8}Q${x + 3} ${y - 7} ${x + 1} ${y - 3}`} stroke="#8a5a32" strokeWidth={2.6} />
    </g>
  )
}
