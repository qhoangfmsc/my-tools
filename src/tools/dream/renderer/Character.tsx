/**
 * A chibi character: 200 units tall, origin between the feet. Cartoon shading: base colour, dark areas, highlights,
 * thin outline. Arms and legs are built from joints so changing pose needs no redrawing.
 */
import { useId, useMemo, type ReactNode } from 'react'
import { cleanSvg } from '../shared/svg'
import type { Actor, Limbs, Look, Role } from '../shared/types'
import { Bust, bustShape, DeepVNeck, deepV, LaceHem, NightgownNeck, nightgownV, ScoopNeck } from './Bust'
import { Beads, GOWN_V, gownSlit, GownTrim, Train } from './Gown'
import { Face } from './Face'
import { Ear, Head } from './faceParts'
import { bareFront, Hair, HairBehind } from './Hair'
import { INK, line, tint } from './ink'

type P = [number, number]
type Pose = Actor['pose']


/** The outline of an arm or leg segment through its joints, widening or narrowing by `widths`. */
function tube(joints: P[], widths: number[]) {
  const left: P[] = []
  const right: P[] = []
  joints.forEach((point, i) => {
    const from = joints[Math.max(0, i - 1)]!
    const to = joints[Math.min(joints.length - 1, i + 1)]!
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    const [nx, ny] = [-(to[1] - from[1]) / length, (to[0] - from[0]) / length]
    left.push([point[0] + (nx * widths[i]!) / 2, point[1] + (ny * widths[i]!) / 2])
    right.unshift([point[0] - (nx * widths[i]!) / 2, point[1] - (ny * widths[i]!) / 2])
  })
  const r = (w: number) => w / 2
  return `M${left.join('L')}A${r(widths.at(-1)!)} ${r(widths.at(-1)!)} 0 0 0 ${right[0]}L${right.slice(1).join('L')}A${r(widths[0]!)} ${r(widths[0]!)} 0 0 0 ${left[0]}Z`
}
const between = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** [elbow, hand] of the left and right arms. */
const ARMS: Record<Pose, [[P, P], [P, P]]> = {
  stand: [[[-27, -80], [-28, -60]], [[27, -80], [28, -60]]],
  sit: [[[-27, -76], [-13, -62]], [[27, -76], [13, -62]]],
  lie: [[[-27, -80], [-30, -60]], [[27, -80], [30, -60]]],
  run: [[[-35, -84], [-29, -66]], [[33, -77], [45, -95]]],
  fly: [[[-36, -98], [-55, -112]], [[36, -98], [55, -112]]],
  fall: [[[-33, -112], [-44, -134]], [[37, -94], [56, -106]]],
  point: [[[-27, -80], [-28, -60]], [[38, -101], [58, -119]]],
  'wave': [[[-27, -80], [-28, -60]], [[39, -92], [43, -119]]],
  jump: [[[-34, -108], [-40, -132]], [[34, -108], [40, -132]]],
  kneel: [[[-24, -76], [-10, -66]], [[24, -76], [10, -66]]],
  roll: [[[-30, -78], [-12, -56]], [[30, -78], [12, -56]]],
  'hold-head': [[[-44, -106], [-36, -138]], [[44, -106], [36, -138]]],
  'hands-up': [[[-30, -114], [-42, -138]], [[30, -114], [42, -138]]],
  'dance': [[[-37, -90], [-46, -114]], [[35, -80], [52, -70]]],
  'sneak': [[[-6, -76], [14, -88]], [[34, -80], [46, -94]]],
  'sprint': [[[-36, -88], [-56, -78]], [[-12, -80], [-34, -66]]],
  'arms-wide': [[[-37, -97], [-60, -98]], [[37, -97], [60, -98]]],
  'reach': [[[-36, -84], [-48, -70]], [[38, -112], [60, -132]]],
  'sit-floor': [[[-30, -76], [-38, -56]], [[30, -76], [38, -56]]],
  'lie-prone': [[[-34, -108], [-26, -132]], [[34, -108], [26, -132]]],
  'think': [[[-6, -74], [18, -78]], [[28, -82], [14, -105]]],
  'cover-face': [[[-34, -92], [-17, -126]], [[34, -92], [17, -126]]],
  'hands-on-hips': [[[-36, -80], [-18, -66]], [[36, -80], [18, -66]]],
  'arms-crossed': [[[-26, -76], [6, -80]], [[26, -76], [-6, -84]]],
  'bow': [[[-22, -76], [-10, -58]], [[22, -76], [10, -58]]],
  kick: [[[-38, -94], [-54, -86]], [[32, -108], [44, -126]]],
  punch: [[[-28, -86], [-12, -98]], [[38, -98], [62, -98]]],
  hug: [[[6, -82], [34, -88]], [[36, -86], [54, -102]]],
  'refuse': [[[-27, -80], [-28, -60]], [[24, -74], [46, -104]]],
  'tiptoe': [[[-24, -74], [-20, -56]], [[24, -74], [20, -56]]],
  'resolve': [[[-36, -80], [-18, -66]], [[42, -88], [52, -114]]],
  'meditate': [[[-32, -76], [-34, -54]], [[32, -76], [34, -54]]],
  'collapse': [[[-6, -70], [8, -46]], [[32, -72], [38, -48]]],
  'dejected': [[[-20, -74], [-14, -52]], [[24, -74], [20, -52]]],
  'strain': [[[-40, -82], [-36, -108]], [[40, -82], [36, -108]]],
  'tilt-head': [[[-27, -80], [-28, -60]], [[27, -80], [28, -60]]]
}
/** [knee, ankle] of the left and right legs. */
const STAND: [[P, P], [P, P]] = [[[-11, -35], [-13, -10]], [[11, -35], [13, -10]]]
const LEGS: Record<Pose, [[P, P], [P, P]]> = {
  stand: STAND, lie: STAND, point: STAND, 'wave': STAND,
  sit: [[[-29, -43], [-27, -12]], [[29, -43], [27, -12]]],
  run: [[[-27, -40], [-47, -31]], [[21, -37], [19, -10]]],
  fly: [[[-15, -35], [-30, -20]], [[8, -35], [-3, -13]]],
  fall: [[[-22, -39], [-33, -19]], [[26, -45], [33, -20]]],
  jump: [[[-26, -42], [-18, -22]], [[26, -42], [18, -22]]],
  kneel: [[[6, -32], [-22, -30]], [[22, -33], [-4, -27]]],
  roll: [[[-27, -60], [-14, -36]], [[27, -60], [14, -36]]],
  'hold-head': STAND, 'hands-up': STAND,
  'dance': [[[-12, -35], [-14, -10]], [[32, -50], [46, -34]]],
  'sneak': [[[-6, -36], [-26, -16]], [[32, -46], [28, -20]]],
  'sprint': [[[-32, -50], [-58, -48]], [[34, -48], [30, -20]]],
  'arms-wide': STAND, 'reach': STAND, 'think': STAND, 'cover-face': STAND, 'hands-on-hips': STAND, 'arms-crossed': STAND, 'bow': STAND, hug: STAND, 'refuse': STAND,
  'sit-floor': [[[-30, -50], [-52, -36]], [[30, -50], [52, -36]]],
  'lie-prone': [[[-12, -35], [-16, -10]], [[20, -38], [34, -58]]],
  kick: [[[-10, -35], [-14, -10]], [[34, -56], [60, -62]]],
  punch: [[[-22, -36], [-32, -10]], [[24, -38], [28, -10]]],
  'tiptoe': [[[-8, -36], [-7, -12]], [[8, -36], [7, -12]]],
  'resolve': [[[-20, -36], [-26, -10]], [[20, -36], [26, -10]]],
  'meditate': [[[-36, -44], [-6, -36]], [[36, -44], [6, -36]]],
  'collapse': [[[4, -26], [-26, -22]], [[18, -28], [-10, -20]]],
  'dejected': [[[-6, -35], [-12, -10]], [[8, -35], [12, -10]]],
  'strain': [[[-28, -38], [-30, -10]], [[28, -38], [30, -10]]],
  'tilt-head': STAND
}
/**
 * Face direction of the pose: [horizontal, vertical] offset of the features. Positive horizontal turns toward the direction of travel (right, with "flip" it
 * becomes left), negative looks away; positive vertical bows, negative looks up.
 */
const GAZE: Partial<Record<Pose, [number, number]>> = {
  run: [11, 0], 'sprint': [13, 2], fly: [10, -3], 'sneak': [12, 3], punch: [11, 0], kick: [10, 0], point: [9, -3], 'reach': [10, -6], hug: [10, 1],
  'bow': [8, 9], 'dejected': [6, 10], 'collapse': [8, 11], 'refuse': [-9, 0], 'think': [-6, -5], 'resolve': [7, -2], 'dance': [-7, 0]
}
/** Wind streaks behind the back when running. */
const WIND: Partial<Record<Pose, string>> = { run: 'M-62 -92h18M-70 -62h24', 'sprint': 'M-92 -118h34M-100 -88h44M-96 -56h36M-80 -26h22' }

/** Arms and legs of each action pose; the motion lives in dream.css. */
const ACT_LIMBS: Partial<Record<NonNullable<Actor['act']>, { pose?: Pose; arms?: Limbs }>> = {
  'talk': { arms: [[[-27, -80], [-28, -60]], [[34, -78], [46, -94]]] },
  'phone': { arms: [[[-27, -76], [-8, -80]], [[27, -76], [8, -80]]] },
  'wave-hello': { pose: 'wave' },
  'clap': { arms: [[[-26, -78], [-5, -86]], [[26, -78], [5, -86]]] },
  'shrug': { arms: [[[-30, -78], [-48, -86]], [[30, -78], [48, -86]]] },
  'giggle': { arms: [[[-31, -76], [-8, -72]], [[31, -76], [8, -72]]] },
  'cheer': { pose: 'hands-up' },
  'stomp': { pose: 'hands-on-hips' },
  'punch-rapid': { pose: 'punch' },
  'sway': { pose: 'hands-on-hips' }
}

/** Impact star, used for punches and stomps. */
const BANG = 'M0 -17L4 -6L15 -10L8 0L17 7L5 7L3 18L-3 7L-14 12L-8 1L-17 -6L-5 -6Z'
const puff = (x: number, s: number) => <path d={`M${x} 2q${s * 4} -14 ${s * 14} -7q${s * 12} -4 ${s * 10} 9z`} />

/** Small details that go with a few action poses. Uses shapes only, no text, because the character may be flipped horizontally. */
const FX: Partial<Record<NonNullable<Actor['act']>, ReactNode>> = {
  'talk': <path className="dm-fx" d="M42 -122l12 -5M44 -111h14M42 -100l12 5" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />,
  'giggle': <path className="dm-fx" d="M-52 -168q-9 8 -7 20M-64 -176q-14 14 -11 34M52 -168q9 8 7 20M64 -176q14 14 11 34" fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" />,
  'stomp': (
    <g className="dm-fx">
      <g fill="#e9e2d6" {...line}>{puff(24, 1)}{puff(2, -1)}</g>
      <path d={BANG} transform="translate(46 -16) scale(0.8)" fill="#ffd23f" {...line} />
      <path d="M-38 8l-12 3M38 10l16 4M14 8l3 9" fill="none" {...line} strokeWidth={2.6} />
    </g>
  ),
  'punch-rapid': (
    <g className="dm-fx">
      <path d={BANG} transform="translate(84 -96)" fill="#ffd23f" {...line} />
      <path d={BANG} transform="translate(72 -124) scale(0.5)" fill="#ff8a3d" {...line} />
      <path d="M24 -112h30M18 -80h34M70 -70l10 8" fill="none" {...line} strokeWidth={2.8} />
    </g>
  ),
  'sway': (
    <g className="dm-fx" fill={INK} stroke={INK} strokeWidth={2.4} strokeLinecap="round">
      <path d="M-66 -150v-22l14 -4v20" fill="none" />
      <ellipse cx={-70} cy={-149} rx={5} ry={4} /><ellipse cx={-56} cy={-155} rx={5} ry={4} />
      <path d="M64 -128v-24q9 3 9 12" fill="none" />
      <ellipse cx={60} cy={-127} rx={5} ry={4} />
    </g>
  ),
  'sigh': <path className="dm-fx" d="M36 -108q4 -9 13 -5q6 -9 15 -2q12 -2 11 8q-2 9 -13 7q-8 7 -16 0q-12 3 -10 -8z" fill="#fff" {...line} />
}

/** How far the head bows in the dejected poses. */
const DROOP: Partial<Record<Pose, string>> = { 'collapse': 'translate(4 10) rotate(18 0 -105)', 'dejected': 'translate(2 7) rotate(11 0 -105)', 'tilt-head': 'rotate(17 0 -105)' }
/** A pose with a hand raised in front of the face: that hand is redrawn after the head so the head does not cover it. */
const OVER: Partial<Record<Pose, (-1 | 1)[]>> = { 'cover-face': [-1, 1], 'think': [1], 'hold-head': [-1, 1], 'refuse': [1] }
/** Pulls the joint back within reach, so self-placed arms and legs do not stretch too long. */
const reach = (from: P, to: P, max: number): P => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  return length <= max ? to : between(from, to, max / length)
}
const fit = ([[a, b], [c, d]]: Limbs, x: number, y: number, max: number): Limbs => {
  const limb = (root: P, mid: P, end: P): [P, P] => {
    const joint = reach(root, mid, max)
    return [joint, reach(joint, end, max)]
  }
  return [limb([-x, y], a, b), limb([x, y], c, d)]
}
/** Rotates the whole body around the middle of the torso; the "male" figure puts the middle of the torso exactly at (x, y). */
const TILT: Partial<Record<Pose, string>> = { sit: 'translate(0 14)', kneel: 'translate(0 20)', 'sneak': 'translate(0 8) rotate(12 0 -40)', 'sprint': 'rotate(24 0 -55)', 'sit-floor': 'translate(0 30)', 'lie-prone': 'rotate(90) translate(0 88)', 'bow': 'rotate(26 0 -60)', 'reach': 'rotate(10 0 -10)', hug: 'rotate(6 0 -30)', kick: 'rotate(-12 0 -40)', punch: 'rotate(7 0 -50)', 'tiptoe': 'translate(0 -9)', 'meditate': 'translate(0 28)', 'collapse': 'translate(0 22) rotate(28 0 -30)', 'dejected': 'rotate(8 0 -20)', roll: 'rotate(100 0 -75)', jump: 'translate(0 -16)', 'dance': 'rotate(-8 0 -55)', lie: 'rotate(-90) translate(0 88)', run: 'rotate(11 0 -55)', fly: 'rotate(15 0 -90)', fall: 'rotate(140 0 -95)' }

/** How each build reshapes the body, not just stretches it: overall width, limb thickness, belly bulge. */
const BUILD: Record<Look['build'], { wide: number; limb: number; belly: number }> = {
  slim: { wide: 0.86, limb: 0.66, belly: 0 },
  medium: { wide: 1, limb: 1, belly: 0 },
  stocky: { wide: 1.14, limb: 1.45, belly: 12 }
}
const buildOf = (look: Look) => BUILD[look.build] ?? BUILD.medium
const BUST: Record<Look['bust'], number> = { small: 0.7, medium: 1.7, large: 3.6 }

const LONG_SLEEVE: Look['top'][] = ['jacket', 'hoodie', 'cloak', 'shirt', 'korean', 'vest', 'sporty', 'cardigan']
/** Skirt outfits: bare legs, flat shoes. */
const SKIRTS: Look['top'][] = ['dress', 'scoop-dress', 'bodycon', 'nightgown', 'tank-set', 'deep-v-set', 'gala-gown', 'skirt', 'cardigan']
/** One-piece dresses: long flared hem, no trousers. */
const DRESSES: Look['top'][] = ['dress', 'scoop-dress']
const SLEEVELESS: Look['top'][] = [...DRESSES, 'bodycon', 'nightgown', 'tank-set', 'deep-v-set', 'gala-gown']

function Hand({ at, from, skin }: { at: P; from: P; skin: string }) {
  const angle = (Math.atan2(at[1] - from[1], at[0] - from[0]) * 180) / Math.PI
  return (
    <g transform={`translate(${at}) rotate(${angle})`}>
      <path d="M-3 -4.5C3 -7 9 -4 9 0.5C9 5 3 6.5 -3 4.5Z" fill={skin} {...line} strokeWidth={1.7} />
      <path d="M0 -4.5Q2 -9 5 -8Q6 -5 3 -3.5" fill={skin} {...line} strokeWidth={1.5} />
    </g>
  )
}

function Arm({ side, elbow, hand, look, pointing }: { side: -1 | 1; elbow: P; hand: P; look: Look; pointing?: boolean }) {
  const shoulder: P = [side * 15, -96]
  const longSleeve = LONG_SLEEVE.includes(look.top)
  const color = look.top === 'korean' ? '#f6f3ee' : look.topColor
  const cuff = longSleeve ? between(elbow, hand, 0.72) : between(shoulder, elbow, 0.8)
  const k = buildOf(look).limb
  const sleeve = longSleeve ? tube([shoulder, elbow, cuff], [13 * k, 11 * k, look.top === 'cloak' ? 15 : 10 * k]) : tube([shoulder, cuff], [13 * k, 11.5 * k])
  return (
    <g>
      <path d={tube([shoulder, elbow, hand], [9 * k, 8 * k, 6.5 * Math.min(k, 1.15)])} fill={look.skin} {...line} />
      <Hand at={hand} from={elbow} skin={look.skin} />
      {pointing && <path d={tube([hand, between(elbow, hand, 1.55)], [4.5, 3.5])} fill={look.skin} {...line} strokeWidth={1.5} />}
      {!SLEEVELESS.includes(look.top) && <path d={sleeve} fill={color} {...line} />}
      {look.top === 'sporty' && <path d={`M${shoulder}L${elbow}L${cuff}`} fill="none" stroke="#fff" strokeWidth={2.4} />}
      {look.top === 'dress' && <ellipse cx={side * 18} cy={-94} rx={8} ry={7} fill={look.topColor} {...line} />}
    </g>
  )
}

function Leg({ side, knee, ankle, look }: { side: -1 | 1; knee: P; ankle: P; look: Look }) {
  const hip: P = [side * 9, -60]
  const bare = SKIRTS.includes(look.top)
  const k = buildOf(look).limb
  const widths = (look.top === 'hiphop' ? [20, 20, 16] : look.top === 'korean' ? [18, 16.5, 15] : [17, 14.5, 12.5]).map((w) => w * k)
  const shin = (Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) * 180) / Math.PI - 90
  return (
    <g>
      <path d={tube([hip, knee, ankle], bare ? [11 * k, 9 * k, 7 * Math.min(k, 1.2)] : widths)} fill={bare ? look.skin : look.bottomColor} {...line} />
      {!bare && <path d={`M${between(hip, knee, 0.75)}q${side * 4} 3 ${side * 6} 0M${between(knee, ankle, 0.7)}q${side * -3} 3 ${side * -6} 1`} fill="none" stroke={tint(look.bottomColor, -0.45)} strokeWidth={1.4} strokeLinecap="round" />}
      {look.top === 'sporty' && <path d={`M${hip}L${knee}L${ankle}`} fill="none" stroke="#fff" strokeWidth={2.4} />}
      {look.top === 'deep-v-set' ? (
        <g transform={`translate(${ankle}) rotate(${shin}) scale(${side} 1)`}>
          <path d="M-6 -3Q0 -5 5 -2Q8 2 14 3.5Q17 5.5 15 8L-5 8Q-8 3 -6 -3Z" fill={look.skin} {...line} strokeWidth={1.6} />
          <path d="M-7 7.5H17Q17 10.5 14 10.5H-5Q-7.5 10 -7 7.5Z" fill={tint(look.bottomColor, -0.45)} {...line} strokeWidth={1.4} />
          <path d="M4 7.5Q6 1 10 3.5M-4 7Q-5 2 -3 -1" fill="none" stroke={tint(look.bottomColor, -0.45)} strokeWidth={2.2} strokeLinecap="round" />
        </g>
      ) : (
      <g transform={`translate(${ankle}) rotate(${shin}) scale(${side * (look.top === 'hiphop' ? 1.2 : 1)} ${look.top === 'hiphop' ? 1.2 : 1})`}>
        <path d="M-7 -3Q0 -6 6 -3Q8 1 14 2.5Q18 5 15 9L-6 9Q-9 4 -7 -3Z" fill={bare ? tint(look.topColor, -0.35) : '#ece7df'} {...line} />
        <path d="M-6.5 6H16Q15 9.5 12 9.5H-4Q-6.5 9 -6.5 6Z" fill={bare ? INK : '#b9b2ac'} {...line} strokeWidth={1.4} />
        {!bare && <path d="M2 -1.5l5 2M0 1.5l5 2" stroke={INK} strokeWidth={1.1} />}
      </g>
      )}
    </g>
  )
}

/** Neck and armholes of the men's tank top, cut out of the torso (each is a closed hole). */
const TANK_HOLES = 'M-8 -104Q-8 -92 0 -92Q8 -92 8 -104ZM-60 -115H-13Q-12 -88 -19 -80H-60ZM60 -115H13Q12 -88 19 -80H60Z'

function Torso({ look }: { look: Look }) {
  const clip = `cut${useId().replace(/\W/g, '')}`
  const base = look.topColor
  const dark = tint(base, -0.3)
  const female = look.gender === 'female'
  const { belly } = buildOf(look)
  const bust = female && look.top !== 'cloak' ? (BUST[look.bust] ?? 1) : 0
  const waist = (look.top === 'hiphop' ? 20 : female ? 12.5 : 16) + (look.build === 'slim' ? -1.5 : belly * 0.4)
  const shoulder = look.top === 'hiphop' ? 23 : female ? 16.5 : 20
  // A bust pushes the side outline out round it and the waist line down below it.
  const shape = bustShape(bust)
  const side = Math.max(shape.x + shape.r + 1, shoulder + bust * 1.2)
  const waistY = bust ? Math.max(-78, shape.y + shape.r + 1) : -78
  const gala = look.top === 'gala-gown'
  const hem = gala ? -4 : look.top === 'cloak' || look.top === 'nightgown' ? -16 : DRESSES.includes(look.top) ? -30 : look.top === 'bodycon' ? -36 : look.top === 'hiphop' ? -48 : look.top === 'croptop' ? Math.max(-72, waistY + 5) : -55
  const wide = gala ? 28 : look.top === 'cloak' ? 32 : look.top === 'nightgown' ? 24 : DRESSES.includes(look.top) ? 31 : look.top === 'bodycon' ? 14.5 : look.top === 'hiphop' ? 25 : female ? 17 : 19
  const chest = (s: number, to: string) => (bust ? `Q${s * side} ${shape.y - shape.r} ${s * side} ${shape.y}Q${s * side} ${shape.y + shape.r} ${to}` : `L${to}`)
  const chestUp = (s: number) => (bust ? `Q${s * side} ${shape.y + shape.r} ${s * side} ${shape.y}Q${s * side} ${shape.y - shape.r} ${s * shoulder} -94` : `L${s * shoulder} -94`)
  // Shoulder, chest (curving out for a bust), waist, then the belly or hips bulging out; down the left, up the right.
  const round = belly > 0 && hem > -50 && look.top !== 'bodycon'
  const hips = look.top === 'bodycon' ? 6 : 0
  const plunge = look.top === 'nightgown'
  const tank = look.top === 'tank-set'
  const vset = look.top === 'deep-v-set'
  // Shorts of the V-neck set curve out over full hips, a little more on heavier builds.
  const hipsOut = belly * 0.3
  // Sleepwear tops are the body outline in skin with the top cut out of it: a V down to the navel, or a tank top's neck and armholes.
  const cut = plunge ? `M-60 -96L${nightgownV(shape.y).slice(1)}L60 -96V0H-60Z` : vset ? `M-60 -96L${deepV().slice(1)}L60 -96V0H-60Z` : gala ? `M-60 -96L${deepV(GOWN_V).slice(1)}L60 -96V20H-60Z${gownSlit(wide, hem)}` : tank ? `M-60 -120H60V0H-60Z${TANK_HOLES}` : null
  const tummy = (s: number, to: string) => (round || hips ? `Q${s * (wide + Math.max(belly, hips))} ${(hem + waistY) / 2} ${to}` : `L${to}`)
  const outline = `M-6 -103Q${1 - shoulder} -101 ${-shoulder} -94${chest(-1, `${-waist} ${waistY}`)}${tummy(-1, `${-wide} ${hem}`)}Q0 ${hem + 7} ${wide} ${hem}`
    + `${tummy(1, `${waist} ${waistY}`)}${chestUp(1)}Q${shoulder - 1} -101 6 -103Q0 -99 -6 -103Z`
  return (
    <g>
      {look.top === 'croptop' && <path d="M-13 -76Q0 -72 13 -76L16 -58Q0 -54 -16 -58Z" fill={look.skin} {...line} />}
      {(look.top === 'skirt' || look.top === 'cardigan') && (
        <g>
          <path d="M-14 -64Q0 -60 14 -64L29 -33Q0 -25 -29 -33Z" fill={look.bottomColor} {...line} />
          <path d="M-8 -60L-15 -31M0 -59V-29M8 -60L15 -31" fill="none" stroke={tint(look.bottomColor, -0.4)} strokeWidth={1.5} />
        </g>
      )}
      {vset && <path d={`M-17 -62Q0 -58 17 -62Q${23 + hipsOut} -55 ${21 + hipsOut} -44Q12 -40 3 -43L0 -50L-3 -43Q-12 -40 ${-21 - hipsOut} -44Q${-23 - hipsOut} -55 -17 -62Z`} fill={look.bottomColor} {...line} />}
      {tank && <path d="M-18 -62Q0 -58 18 -62L20 -44Q11 -42 3 -44L0 -52L-3 -44Q-11 -42 -20 -44Z" fill={look.bottomColor} {...line} />}
      {gala && <Train wide={wide} hem={hem} color={base} />}
      {cut && <><clipPath id={clip}><path d={cut} clipRule="evenodd" /></clipPath>{gala && <clipPath id={`${clip}s`}><path d={`M-60 -130H60V20H-60Z${gownSlit(wide, hem)}`} clipRule="evenodd" /></clipPath>}<path d={outline} fill={look.skin} clipPath={gala ? `url(#${clip}s)` : undefined} {...line} /></>}
      <g clipPath={cut ? `url(#${clip})` : undefined}>
      <path d={outline} fill={look.top === 'korean' ? '#f6f3ee' : base} {...(cut ? {} : line)} />
      {/* Dark patch on the right and under the chin. */}
      <path d={`M9 -98L${shoulder} -94${chest(1, `${waist} ${waistY}`)}${tummy(1, `${wide} ${hem}`)}Q${wide / 2} ${hem + 4} ${wide * 0.35} ${hem + 3}L8 -76Z`} fill={dark} opacity={0.4} />
      {(plunge || vset || gala) && bust > 0 && <Bust size={bust} color={base} />}
      {gala && <Beads color={base} waist={waist} waistY={waistY} wide={wide} hem={hem} />}
      </g>
      <path d="M-9 -101Q0 -88 9 -101Q0 -97 -9 -101Z" fill={dark} opacity={0.6} />
      <path d={`M-12 ${hem - 6}q6 -2 11 1${bust ? '' : 'M-10 -80q4 4 9 4'}`} fill="none" stroke={tint(base, -0.45)} strokeWidth={1.4} strokeLinecap="round" />
      {look.top === 'tshirt' && <path d={`M-7 -102.5Q0 -95 7 -102.5${bust ? '' : 'M5 -87h8v8q-4 2 -8 0Z'}`} fill="none" {...line} strokeWidth={1.4} />}
      {look.top === 'jacket' && (
        <>
          <path d={`M-6 -101L0 -80L6 -101V${hem + 4}H-6Z`} fill="#f4f1ec" {...line} strokeWidth={1.5} />
          <path d="M-7 -103L-13 -90L-2 -80M7 -103L13 -90L2 -80" fill={tint(base, 0.15)} {...line} strokeWidth={1.6} />
        </>
      )}
      {look.top === 'hoodie' && <path d="M-13 -102Q0 -80 13 -102Q0 -94 -13 -102ZM-4 -89v14M4 -89v14M-11 -64h22l-3 -9h-16Z" fill={dark} {...line} strokeWidth={1.5} />}
      {DRESSES.includes(look.top) && <path d="M-16 -72Q0 -66 16 -72M-12 -66L-18 -33M0 -66V-27M12 -66L18 -33" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.6} strokeLinecap="round" />}
      {look.top === 'shirt' && <path d={`M-7 -103L-11 -93L0 -97L11 -93L7 -103M0 -97V${hem + 3}M-1 -89h2M-1 -80h2M-1 -71h2`} fill={tint(base, 0.2)} {...line} strokeWidth={1.6} />}
      {look.top === 'korean' && (
        <g>
          <path d={`M-14 -97L0 -77L14 -97L${waist + 2} -78L${wide + 2} ${hem}Q0 ${hem + 7} ${-wide - 2} ${hem}L${-waist - 2} -78Z`} fill={base} {...line} />
          <path d="M-7 -103L-10 -94L0 -97L10 -94L7 -103" fill="#fff" {...line} strokeWidth={1.5} />
          <path d={`M-13 -95L0 -77L13 -95M${-wide} ${hem - 4}Q0 ${hem + 2} ${wide} ${hem - 4}`} fill="none" stroke={tint(base, -0.4)} strokeWidth={2} />
        </g>
      )}
      {look.top === 'vest' && (
        <g>
          <path d="M-8 -102L0 -76L8 -102Q0 -98 -8 -102Z" fill="#fff" {...line} strokeWidth={1.5} />
          <path d="M-2.5 -97h5l-1 4l2 14l-3.5 4l-3.5 -4l2 -14Z" fill={tint(look.bottomColor, -0.2)} {...line} strokeWidth={1.2} />
          <path d={`M-9 -102L-13 -91L-7 -89L0 -74L7 -89L13 -91L9 -102M0 -74V${hem + 3}`} fill="none" {...line} strokeWidth={1.8} />
          <circle cx={3} cy={-68} r={1.6} fill={INK} />
        </g>
      )}
      {look.top === 'sporty' && <path d={`M-7 -103L-8 -94H8L7 -103M0 -94V${hem + 3}M${-waist} -78L-4 -86M${waist} -78L4 -86`} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />}
      {look.top === 'cardigan' && (
        <g>
          <path d={`M-7 -102L0 -82L7 -102Q0 -97 -7 -102Z`} fill="#fff" {...line} strokeWidth={1.4} />
          <path d={`M0 -82V${hem + 3}`} stroke={tint(base, -0.4)} strokeWidth={1.8} />
          {[-76, -68, -60].map((y) => <circle key={y} cx={3} cy={y} r={1.7} fill="#fff" stroke={INK} strokeWidth={1} />)}
        </g>
      )}
      {look.top === 'hiphop' && (
        <g>
          <path d="M-8 -101Q-9 -78 0 -74Q9 -78 8 -101" fill="none" stroke="#f2c14e" strokeWidth={3} strokeDasharray="3.5 1.5" />
          <circle cy={-72} r={4.5} fill="#f2c14e" {...line} strokeWidth={1.4} />
          <path d={`M${-wide + 3} -58Q0 -52 ${wide - 3} -58`} fill="none" stroke="#fff" strokeWidth={3} />
        </g>
      )}
      {look.top === 'croptop' && <path d="M-12 -74Q0 -70 12 -74" fill="none" stroke={tint(base, -0.4)} strokeWidth={2} />}
      {look.top === 'cloak' && <path d="M0 -99V-14M-17 -68H17" fill="none" stroke={tint(base, 0.45)} strokeWidth={3} />}
      {round && <path d={`M${-wide * 0.55} ${hem - 9}Q0 ${hem - 1} ${wide * 0.55} ${hem - 9}`} fill="none" stroke={tint(base, -0.4)} strokeWidth={1.5} strokeLinecap="round" />}
      {bust > 0 && !plunge && !vset && !gala && <Bust size={bust} color={look.top === 'korean' ? '#f6f3ee' : base} />}
      {tank && <path d="M-8 -103Q-8 -92 0 -92Q8 -92 8 -103M-13 -103Q-12 -88 -19 -80M13 -103Q12 -88 19 -80" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.8} strokeLinejoin="round" />}
      {plunge && <path d={`M${-wide + 2} ${hem - 4}Q0 ${hem + 2} ${wide - 2} ${hem - 4}M-6 -60L-9 ${hem - 2}M6 -60L9 ${hem - 2}`} fill="none" stroke={tint(base, 0.35)} strokeWidth={1.6} strokeLinecap="round" />}
      {plunge && <LaceHem wide={wide} hem={hem} color={base} />}
      {plunge && <NightgownNeck shape={bustShape(bust)} skin={look.skin} trim={tint(base, -0.35)} strap={base} />}
      {look.top === 'bodycon' && (
        <g>
          <path d={`M-12 -101.5V${bust ? shape.y - shape.r * 0.7 : -94}Q0 ${bust ? shape.y - shape.r * 0.2 : -91} 12 ${bust ? shape.y - shape.r * 0.7 : -94}V-101.5Q0 -98 -12 -101.5Z`} fill={look.skin} />
          <path d={`M-12 -101.5V${bust ? shape.y - shape.r * 0.7 : -94}Q0 ${bust ? shape.y - shape.r * 0.2 : -91} 12 ${bust ? shape.y - shape.r * 0.7 : -94}V-101.5`} fill="none" stroke={tint(base, -0.35)} strokeWidth={2} strokeLinecap="round" />
          <path d={`M${-waist + 3} ${waistY + 6}Q0 ${waistY + 9} ${waist - 3} ${waistY + 6}M${-wide + 4} ${hem - 10}Q0 ${hem - 6} ${wide - 4} ${hem - 10}`} fill="none" stroke={tint(base, -0.4)} strokeWidth={1.3} strokeLinecap="round" />
        </g>
      )}
      {vset && <DeepVNeck skin={look.skin} trim={tint(base, -0.35)} strap={base} bust={bust} />}
      {gala && <><GownTrim wide={wide} hem={hem} color={base} /><DeepVNeck skin={look.skin} trim={tint(base, 0.5)} strap={base} bust={bust} tip={GOWN_V} /></>}
      {look.top === 'scoop-dress' && <ScoopNeck skin={look.skin} trim={tint(base, -0.35)} bust={bust} />}
    </g>
  )
}

/** The beard part below the mouth, drawn before the face. */
const BEARD: Partial<Record<Look['beard'], string>> = {
  'chinstrap': 'M-36 -138C-36 -112 -20 -97 0 -96C20 -97 36 -112 36 -138C31 -124 24 -121 15 -123Q0 -127 -15 -123C-24 -121 -31 -124 -36 -138Z',
  long: 'M-33 -130C-32 -108 -24 -92 -14 -81Q-7 -72 0 -62Q7 -72 14 -81C24 -92 32 -108 33 -130C26 -119 15 -123 0 -124C-15 -123 -26 -119 -33 -130Z',
  goatee: 'M-9 -107Q0 -103 9 -107Q8 -95 0 -90Q-8 -95 -9 -107Z'
}
const STUBBLE = 'M-33 -127C-30 -114 -22 -109 -12 -106Q0 -101 12 -106C22 -109 30 -114 33 -127C24 -117 14 -123 0 -122C-14 -123 -24 -117 -33 -127Z'
const MUSTACHE = 'M0 -120.5C-5 -124 -12 -121 -14 -115C-9 -118 -4 -117 0 -118C4 -117 9 -118 14 -115C12 -121 5 -124 0 -120.5Z'

function Beard({ look }: { look: Look }) {
  const shape = BEARD[look.beard]
  if (look.beard === 'stubble') return <path d={STUBBLE} fill={look.beardColor} opacity={0.3} />
  if (!shape) return null
  return (
    <g>
      <path d={shape} fill={look.beardColor} {...line} />
      {/* Leave skin around the mouth so the mouth line does not sink into the beard. */}
      {look.beard !== 'goatee' && <ellipse cy={-112.5} rx={13} ry={8} fill={look.skin} />}
    </g>
  )
}

/** The moustache above the mouth, drawn after the face. */
const Mustache = ({ look }: { look: Look }) =>
  look.beard === 'mustache' || look.beard === 'goatee' || look.beard === 'chinstrap' || look.beard === 'long' ? <path d={MUSTACHE} fill={look.beardColor} {...line} strokeWidth={1.4} /> : null

/** One right lens, centre at (17, -134); the left is mirrored. */
const LENS: Record<Exclude<Look['glasses'], 'none'>, string> = {
  'rounded': 'M13 -146h8q9 0 9 9v5q0 9 -9 9h-8q-9 0 -9 -9v-5q0 -9 9 -9Z',
  round: 'M4 -134a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z',
  square: 'M7 -144h20q3 0 3 3v15q0 3 -3 3h-20q-3 0 -3 -3v-15q0 -3 3 -3Z',
  'cat-eye': 'M4 -138Q6 -144 17 -144Q28 -145 35 -151Q33 -138 30 -132Q27 -123 16 -123Q5 -124 4 -138Z',
  sunglasses: 'M5 -143Q18 -147 31 -143Q31 -124 19 -123Q6 -123 5 -143Z'
}

function Glasses({ look }: { look: Look }) {
  // AI characters drawn earlier wear glasses via "extra".
  const kind = look.glasses && look.glasses !== 'none' ? look.glasses : look.extra === 'goggles' ? 'rounded' : null
  if (!kind) return null
  const frame = look.glassesColor ?? INK
  const dark = kind === 'sunglasses'
  return (
    <g stroke={frame} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round">
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d={LENS[kind]} fill={dark ? '#14121c' : '#cfeaff'} fillOpacity={dark ? 0.92 : 0.18} />
          <path d="M30 -137L37 -134" fill="none" />
          {dark && <path d="M10 -139l7 -2" stroke="#fff" strokeOpacity={0.55} />}
        </g>
      ))}
      <path d="M-4 -138q4 -3 8 0" fill="none" />
    </g>
  )
}

function Extra({ look }: { look: Look }) {
  if (look.extra === 'hat') return <g {...line}><path d="M-39 -167Q-34 -204 0 -204Q34 -204 39 -167Q0 -180 -39 -167Z" fill={look.topColor} /><path d="M-39 -167Q0 -180 39 -167Q60 -164 62 -154Q30 -168 -36 -158Z" fill={tint(look.topColor, -0.3)} /></g>
  if (look.extra === 'horns') return <path d="M-28 -176Q-46 -196 -38 -216Q-30 -196 -12 -186ZM28 -176Q46 -196 38 -216Q30 -196 12 -186Z" fill="#8c3b4a" {...line} />
  if (look.extra === 'cat-ears') return <g {...line}><path d="M-38 -166L-39 -207L-10 -185ZM38 -166L39 -207L10 -185Z" fill={look.hairColor} /><path d="M-32 -175L-33 -195L-19 -185ZM32 -175L33 -195L19 -185Z" fill="#ffa9b8" strokeWidth={1} /></g>
  return null
}

const TALL: Record<Look['height'], number> = { short: 0.86, medium: 1, tall: 1.17 }

const WING = 'M10 -86C40 -138 86 -138 96 -108C86 -110 82 -104 84 -96C74 -102 68 -96 70 -86C60 -92 52 -86 54 -76C40 -82 22 -74 10 -68Z'

function Body({ look, actor }: { look: Look; actor: Actor }) {
  const { face, act } = actor
  const acting = act ? ACT_LIMBS[act] : undefined
  const pose = act ? (acting?.pose ?? 'stand') : actor.pose
  const free = act ? acting?.arms : actor.arms
  const [leftArm, rightArm] = free ? fit(free, 15, -96, 28) : ARMS[pose]
  const [leftLeg, rightLeg] = actor.legs && !act ? fit(actor.legs, 9, -60, 32) : LEGS[pose]
  const skinShade = tint(look.skin, -0.2)
  const tall = TALL[look.height] ?? 1
  const body = `scale(${buildOf(look).wide} ${tall})`
  // Height only stretches the body and legs; the head keeps its size, raised along with the neck.
  const head = `translate(0 ${-105 * (tall - 1)})`
  const [turn, nod] = act === 'phone' ? [0, 8] : (GAZE[pose] ?? [0, 0])
  // Turning sideways pushes the features to one side and narrows them a little.
  const gaze = turn || nod ? `translate(${turn} ${nod}) scale(${turn ? 0.88 : 1} 1)` : undefined
  return (
    <g className={act && `dm-act-${act}`}>
    <g className="dm-whole">
    <g transform={TILT[pose]}>
      {look.extra === 'wings' && <g fill="#fdfbff" {...line} transform={body}><path d={WING} /><path d={WING} transform="scale(-1 1)" /></g>}
      <g className="dm-head"><g transform={head}><HairBehind look={look} /></g></g>
      <g transform={body}>
      <Leg side={-1} knee={leftLeg[0]} ankle={leftLeg[1]} look={look} />
      <g className="dm-leg-r"><Leg side={1} knee={rightLeg[0]} ankle={rightLeg[1]} look={look} /></g>
      {!SKIRTS.includes(look.top) && look.top !== 'cloak' && <path d="M-17 -62Q0 -58 17 -62L17 -52Q8 -48 0 -54Q-8 -48 -17 -52Z" fill={look.bottomColor} {...line} />}
      <path d="M-6 -112h12v11q-6 5 -12 0Z" fill={skinShade} {...line} strokeWidth={1.6} />
      <Torso look={look} />
      <g className="dm-arm-l"><Arm side={-1} elbow={leftArm[0]} hand={leftArm[1]} look={look} /></g>
      <g className="dm-arm-r"><Arm side={1} elbow={rightArm[0]} hand={rightArm[1]} look={look} pointing={pose === 'point' && !free} /></g>
      </g>
      {/* Head */}
      <g transform={`${head} ${DROOP[pose] ?? ''}`}>
      <g className="dm-head">
      {!turn && ([-1, 1] as const).map((s) => <Ear key={s} s={s} x={s * 36} look={look} />)}
      <Head look={look} />
      {look.build === 'stocky' && <path d="M-10 -97Q0 -93 10 -97" fill="none" stroke={skinShade} strokeWidth={1.6} strokeLinecap="round" />}
      {!bareFront(look.hair) && <path d="M-35 -150C-34 -182 34 -182 35 -150L28 -146Q18 -158 4 -154Q-12 -142 -30 -145Z" fill={skinShade} opacity={0.55} />}
      <path d="M33 -136Q32 -116 12 -106Q26 -118 27 -134Z" fill={skinShade} opacity={0.5} />
      {/* A side-turned face shows only the far ear, set back inside. */}
      {turn !== 0 && <Ear s={turn > 0 ? -1 : 1} x={(turn > 0 ? -1 : 1) * 29} look={look} />}
      <g transform={gaze}>
        <Beard look={look} />
        <Face face={face} look={look} />
        <Mustache look={look} />
        {act === 'talk' && <ellipse className="dm-mouth" cy={-113} rx={7} ry={6.5} fill="#8a2f45" {...line} strokeWidth={1.8} />}
      </g>
      <Hair look={look} />
      <g transform={gaze}><Glasses look={look} /></g>
      <Extra look={look} />
      </g>
      </g>
      {act === 'phone' && (
        <g transform={body}>
          <rect x={-10} y={-98} width={20} height={30} rx={4} fill="#2f3650" {...line} />
          <rect className="dm-screen" x={-7} y={-95} width={14} height={23} rx={2} fill="#bfe6ff" />
          <g className="dm-thumb-l"><ellipse cx={-8} cy={-77} rx={5} ry={4} fill={look.skin} {...line} strokeWidth={1.5} /></g>
          <g className="dm-thumb-r"><ellipse cx={8} cy={-77} rx={5} ry={4} fill={look.skin} {...line} strokeWidth={1.5} /></g>
        </g>
      )}
      {!free && OVER[pose] && (
        <g transform={body}>{OVER[pose].map((side) => <Arm key={side} side={side} elbow={(side < 0 ? leftArm : rightArm)[0]} hand={(side < 0 ? leftArm : rightArm)[1]} look={look} />)}</g>
      )}
    </g>
    </g>
    </g>
  )
}

/** A frame with no drawing of its own uses the saved standing picture: lying, falling, running poses tilt the whole picture. */
const ART_TILT: Partial<Record<Pose, string>> = { lie: 'translate(100 0) rotate(-90)', fall: 'rotate(25 0 -100)', run: 'rotate(8 0 -100)' }

function Drawn({ art, tilt }: { art: string; tilt?: string }) {
  // Each copy has its own id so colour gradients do not collide.
  const prefix = `c${useId().replace(/\W/g, '')}-`
  const html = useMemo(() => cleanSvg(art, prefix), [art, prefix])
  return <g transform={tilt} dangerouslySetInnerHTML={{ __html: html }} />
}

/** A pose not touching the ground has no shadow under the feet. */
const AIRBORNE: Pose[] = ['fly', 'fall', 'lie', 'lie-prone', 'jump', 'roll']
const MOVE_OF: Partial<Record<Pose, Actor['move']>> = { fly: 'fly', fall: 'fly', run: 'dash', jump: 'jump', roll: 'roll', 'dance': 'dance', 'sprint': 'dash', 'strain': 'shiver' }
/** "still" means fully still: anything that needs no motion runs no animation. */
const MOVE_CLASS: Record<NonNullable<Actor['move']>, string> = { still: '', jump: 'dm-hop', roll: 'dm-roll', shiver: 'dm-shake', dance: 'dm-dance', dash: 'dm-run', fly: 'dm-float' }

export function Character({ actor, role, delay = 0 }: { actor: Actor; role: Pick<Role, 'look' | 'art'>; delay?: number }) {
  const scale = actor.h / 200
  const move = actor.act ? 'still' : (actor.move ?? MOVE_OF[actor.pose] ?? 'still')
  return (
    <g transform={`translate(${actor.x} ${actor.y}) scale(${actor.flip ? -scale : scale} ${scale})`}>
      {(actor.act || !AIRBORNE.includes(actor.pose)) && !actor.out && <ellipse cy={2} rx={34} ry={6} fill="#14081f" opacity={0.28} />}
      {!actor.act && WIND[actor.pose] && <path d={WIND[actor.pose]} className="dm-pulse" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.85} style={{ filter: 'drop-shadow(0 0 1.5px #2a1c2e)' }} />}
      <g className={MOVE_CLASS[move]} style={{ animationDelay: `${delay}s` }}>
        <g transform={actor.spin ? `rotate(${actor.spin} 0 -90)` : undefined}>
          {role.art ? <Drawn art={actor.art || role.art} tilt={actor.art ? undefined : ART_TILT[actor.pose]} /> : <Body look={role.look} actor={actor} />}
        </g>
      </g>
      {actor.act && FX[actor.act] && <g className={`dm-act-${actor.act}`}>{FX[actor.act]}</g>}
    </g>
  )
}
