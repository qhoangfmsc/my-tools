/**
 * A chibi character: 200 units tall, origin between the feet. Cartoon shading: base colour, dark areas, highlights,
 * thin outline. Arms and legs are built from joints so changing pose needs no redrawing.
 */
import { useId, useMemo, type ReactNode } from 'react'
import { cleanSvg } from '../shared/svg'
import type { Actor, Limbs, Look, Role } from '../shared/types'

type P = [number, number]
type Pose = Actor['pose']

const INK = '#2a1c2e'
const line = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** Mixes colour: negative `amount` darkens (towards purple), positive lightens. */
function tint(color: string, amount: number) {
  const target = amount < 0 ? [45, 20, 70] : [255, 250, 240]
  const t = Math.abs(amount)
  return `#${[0, 1, 2].map((i) => Math.round(parseInt(color.slice(1 + i * 2, 3 + i * 2), 16) * (1 - t) + target[i]! * t).toString(16).padStart(2, '0')).join('')}`
}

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

const LONG_SLEEVE: Look['top'][] = ['jacket', 'hoodie', 'cloak', 'shirt', 'korean', 'vest', 'sporty', 'cardigan']
/** Skirt outfits: bare legs, flat shoes. */
const SKIRTS: Look['top'][] = ['dress', 'skirt', 'cardigan']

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
  const sleeve = longSleeve ? tube([shoulder, elbow, cuff], [13, 11, look.top === 'cloak' ? 15 : 10]) : tube([shoulder, cuff], [13, 11.5])
  return (
    <g>
      <path d={tube([shoulder, elbow, hand], [9, 8, 6.5])} fill={look.skin} {...line} />
      <Hand at={hand} from={elbow} skin={look.skin} />
      {pointing && <path d={tube([hand, between(elbow, hand, 1.55)], [4.5, 3.5])} fill={look.skin} {...line} strokeWidth={1.5} />}
      {look.top !== 'dress' && <path d={sleeve} fill={color} {...line} />}
      {look.top === 'sporty' && <path d={`M${shoulder}L${elbow}L${cuff}`} fill="none" stroke="#fff" strokeWidth={2.4} />}
      {look.top === 'dress' && <ellipse cx={side * 18} cy={-94} rx={8} ry={7} fill={look.topColor} {...line} />}
    </g>
  )
}

function Leg({ side, knee, ankle, look }: { side: -1 | 1; knee: P; ankle: P; look: Look }) {
  const hip: P = [side * 9, -60]
  const bare = SKIRTS.includes(look.top)
  const widths = look.top === 'hiphop' ? [20, 20, 16] : look.top === 'korean' ? [18, 16.5, 15] : [17, 14.5, 12.5]
  const shin = (Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) * 180) / Math.PI - 90
  return (
    <g>
      <path d={tube([hip, knee, ankle], bare ? [11, 9, 7] : widths)} fill={bare ? look.skin : look.bottomColor} {...line} />
      {!bare && <path d={`M${between(hip, knee, 0.75)}q${side * 4} 3 ${side * 6} 0M${between(knee, ankle, 0.7)}q${side * -3} 3 ${side * -6} 1`} fill="none" stroke={tint(look.bottomColor, -0.45)} strokeWidth={1.4} strokeLinecap="round" />}
      {look.top === 'sporty' && <path d={`M${hip}L${knee}L${ankle}`} fill="none" stroke="#fff" strokeWidth={2.4} />}
      <g transform={`translate(${ankle}) rotate(${shin}) scale(${side * (look.top === 'hiphop' ? 1.2 : 1)} ${look.top === 'hiphop' ? 1.2 : 1})`}>
        <path d="M-7 -3Q0 -6 6 -3Q8 1 14 2.5Q18 5 15 9L-6 9Q-9 4 -7 -3Z" fill={bare ? tint(look.topColor, -0.35) : '#ece7df'} {...line} />
        <path d="M-6.5 6H16Q15 9.5 12 9.5H-4Q-6.5 9 -6.5 6Z" fill={bare ? INK : '#b9b2ac'} {...line} strokeWidth={1.4} />
        {!bare && <path d="M2 -1.5l5 2M0 1.5l5 2" stroke={INK} strokeWidth={1.1} />}
      </g>
    </g>
  )
}

function Torso({ look }: { look: Look }) {
  const base = look.topColor
  const dark = tint(base, -0.3)
  const female = look.gender === 'female'
  const hem = look.top === 'cloak' ? -16 : look.top === 'dress' ? -30 : look.top === 'hiphop' ? -48 : look.top === 'croptop' ? -72 : -55
  const wide = look.top === 'cloak' ? 32 : look.top === 'dress' ? 31 : look.top === 'hiphop' ? 25 : female ? 17 : 19
  const waist = look.top === 'hiphop' ? 20 : female ? 12.5 : 16
  const shoulder = look.top === 'hiphop' ? 23 : female ? 16.5 : 20
  return (
    <g>
      {look.top === 'croptop' && <path d="M-13 -76Q0 -72 13 -76L16 -58Q0 -54 -16 -58Z" fill={look.skin} {...line} />}
      {(look.top === 'skirt' || look.top === 'cardigan') && (
        <g>
          <path d="M-14 -64Q0 -60 14 -64L29 -33Q0 -25 -29 -33Z" fill={look.bottomColor} {...line} />
          <path d="M-8 -60L-15 -31M0 -59V-29M8 -60L15 -31" fill="none" stroke={tint(look.bottomColor, -0.4)} strokeWidth={1.5} />
        </g>
      )}
      <path d={`M-6 -103Q${1 - shoulder} -101 ${-shoulder} -94L${-waist} -78L${-wide} ${hem}Q0 ${hem + 7} ${wide} ${hem}L${waist} -78L${shoulder} -94Q${shoulder - 1} -101 6 -103Q0 -99 -6 -103Z`} fill={look.top === 'korean' ? '#f6f3ee' : base} {...line} />
      {/* Dark patch on the right and under the chin. */}
      <path d={`M9 -98L${shoulder} -94L${waist} -78L${wide} ${hem}Q${wide / 2} ${hem + 4} ${wide * 0.35} ${hem + 3}L8 -76Z`} fill={dark} opacity={0.4} />
      <path d="M-9 -101Q0 -88 9 -101Q0 -97 -9 -101Z" fill={dark} opacity={0.6} />
      <path d={`M-12 ${hem - 6}q6 -2 11 1M-10 -80q4 4 9 4`} fill="none" stroke={tint(base, -0.45)} strokeWidth={1.4} strokeLinecap="round" />
      {look.top === 'tshirt' && <path d="M-7 -102.5Q0 -95 7 -102.5M5 -87h8v8q-4 2 -8 0Z" fill="none" {...line} strokeWidth={1.4} />}
      {look.top === 'jacket' && (
        <>
          <path d={`M-6 -101L0 -80L6 -101V${hem + 4}H-6Z`} fill="#f4f1ec" {...line} strokeWidth={1.5} />
          <path d="M-7 -103L-13 -90L-2 -80M7 -103L13 -90L2 -80" fill={tint(base, 0.15)} {...line} strokeWidth={1.6} />
        </>
      )}
      {look.top === 'hoodie' && <path d="M-13 -102Q0 -80 13 -102Q0 -94 -13 -102ZM-4 -89v14M4 -89v14M-11 -64h22l-3 -9h-16Z" fill={dark} {...line} strokeWidth={1.5} />}
      {look.top === 'dress' && <path d="M-16 -72Q0 -66 16 -72M-12 -66L-18 -33M0 -66V-27M12 -66L18 -33" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.6} strokeLinecap="round" />}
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
    </g>
  )
}

/** [horizontal stretch, vertical stretch, slant] of each eye shape. */
const EYE_FORM: Record<Look['eyeShape'], [number, number, number]> = { round: [1, 1, 0], 'almond': [1.12, 0.78, -4], 'monolid': [1.05, 0.66, -2], upturned: [1.04, 0.82, -12], droopy: [1, 0.9, 10] }

function Eye({ x, face, look }: { x: number; face: Actor['face']; look: Look }) {
  const color = look.eyes
  const [sx, sy, slant] = EYE_FORM[look.eyeShape] ?? EYE_FORM.round
  const small = face === 'scared' || face === 'surprised' || face === 'furious' || face === 'hatred'
  const narrow = face === 'cool' || face === 'angry' || face === 'hatred' || face === 'gritted'
  const s = x < 0 ? -1 : 1
  const ry = narrow ? 6.5 : small ? 11 : 10
  return (
    <g transform={`translate(${x} -134) rotate(${s * slant}) scale(${sx} ${sy})`}>
      {look.gender === 'female' && <path d={`M${s * 9} ${-ry * 0.55}l${s * 6} -1M${s * 7} ${-ry * 0.85}l${s * 5} -4`} stroke={INK} strokeWidth={2} strokeLinecap="round" />}
      {look.eyeShape !== 'monolid' && look.eyeShape !== 'round' && <path d={`M-7 ${-ry - 3.5}Q0 ${-ry - 6} 7 ${-ry - 3.5}`} fill="none" stroke={INK} strokeWidth={1} />}
      <ellipse rx={9} ry={ry} fill="#fff" />
      <ellipse cy={1} rx={small ? 3.6 : 7} ry={small ? 4.4 : ry - 1} fill={tint(color, -0.45)} />
      {!small && <ellipse cy={ry * 0.4} rx={5.2} ry={ry * 0.42} fill={tint(color, 0.4)} />}
      <ellipse cy={1} rx={small ? 1.6 : 3} ry={small ? 2 : ry * 0.4} fill="#120a16" />
      <circle cx={2.8} cy={-ry * 0.4} r={small ? 1.8 : 3} fill="#fff" />
      <circle cx={-3} cy={ry * 0.45} r={1.5} fill="#fff" />
      <path d={`M${s * -10} ${-ry * 0.45}Q0 ${-ry - 4} ${s * 10} ${-ry * 0.7}L${s * 13} ${-ry * 0.95}`} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M-5 ${ry}Q0 ${ry + 1.5} 5 ${ry}`} fill="none" stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
    </g>
  )
}

const BROWS: Record<Actor['face'], string> = {
  'normal': 'M-25 -150Q-17 -154 -9 -151M25 -150Q17 -154 9 -151',
  happy: 'M-25 -150Q-17 -157 -9 -152M25 -150Q17 -157 9 -152',
  scared: 'M-26 -149Q-18 -153 -9 -158M26 -149Q18 -153 9 -158',
  sad: 'M-26 -148L-9 -156M26 -148L9 -156',
  cry: 'M-26 -148L-9 -156M26 -148L9 -156',
  angry: 'M-27 -156L-8 -145M27 -156L8 -145',
  cool: 'M-27 -150L-8 -145M27 -152L8 -147',
  'surprised': 'M-25 -155Q-17 -162 -9 -156M25 -155Q17 -162 9 -156',
  closed: 'M-25 -149Q-17 -153 -9 -150M25 -149Q17 -153 9 -150',
  pain: 'M-26 -152L-9 -147M26 -152L9 -147',
  'laugh': 'M-25 -150Q-17 -158 -9 -153M25 -150Q17 -158 9 -153',
  'sob': 'M-26 -146L-9 -158M26 -146L9 -158',
  dizzy: 'M-26 -152Q-18 -156 -9 -149M26 -149Q18 -156 9 -152',
  love: 'M-25 -153Q-17 -159 -9 -154M25 -153Q17 -159 9 -154',
  'shy': 'M-26 -149L-9 -154M26 -149L9 -154',
  'sleepy': 'M-25 -147Q-17 -150 -9 -148M25 -147Q17 -150 9 -148',
  'wink': 'M-25 -150Q-17 -156 -9 -152M25 -148Q17 -150 9 -148',
  'tongue': 'M-25 -150Q-17 -156 -9 -152M25 -150Q17 -156 9 -152',
  'doubt': 'M-26 -146L-8 -147M26 -158Q17 -162 9 -153',
  blank: 'M-25 -150h16M9 -150h16',
  'pleading': 'M-26 -149Q-18 -156 -9 -157M26 -149Q18 -156 9 -157',
  'sly': 'M-27 -155Q-18 -150 -8 -145M27 -155Q18 -150 8 -145',
  // The meme face draws its own eyebrows.
  'meme-smirk': '', 'meme-snicker': '', 'meme-disgust': '', 'meme-puzzled': '', 'meme-dazed': '',
  'furious': 'M-30 -161L-6 -143M30 -161L6 -143',
  'hatred': 'M-30 -152L-5 -141M30 -152L5 -141M-3 -150l2 7M4 -150l-2 7',
  'scornful': 'M-26 -149h17M26 -159Q17 -164 9 -154',
  'fierce': 'M-29 -158L-7 -147M29 -158L7 -147',
  'despair': 'M-26 -146Q-18 -148 -9 -155M26 -146Q18 -148 9 -155',
  'gritted': 'M-28 -154L-8 -146M28 -154L8 -146'
}
const MOUTHS: Record<Actor['face'], string> = {
  'normal': 'M-5 -115Q0 -111 5 -115',
  happy: 'M-11 -119Q0 -117 11 -119Q8 -105 0 -105Q-8 -105 -11 -119Z',
  scared: 'M-7 -110Q-6 -119 0 -119Q6 -119 7 -110Q3 -112 0 -110Q-3 -112 -7 -110Z',
  sad: 'M-6 -111Q0 -117 6 -111',
  cry: 'M-8 -108Q-5 -118 0 -118Q5 -118 8 -108Q0 -112 -8 -108Z',
  angry: 'M-9 -110Q0 -120 9 -110Q0 -112 -9 -110Z',
  cool: 'M-6 -113Q2 -112 9 -118',
  'surprised': 'M0 -119C7 -119 7 -107 0 -107C-7 -107 -7 -119 0 -119Z',
  closed: 'M-4 -113h8',
  pain: 'M-8 -111l4 -4l4 4l4 -4l4 4',
  'laugh': 'M-14 -120Q0 -118 14 -120Q11 -101 0 -101Q-11 -101 -14 -120Z',
  'sob': 'M-12 -105Q-10 -121 0 -121Q10 -121 12 -105Q0 -110 -12 -105Z',
  dizzy: 'M-9 -112q4.5 -6 9 0t9 0',
  love: 'M-10 -118Q0 -116 10 -118Q7 -107 0 -107Q-7 -107 -10 -118Z',
  'shy': 'M-4 -113q4 -3 8 0',
  'sleepy': 'M0 -116C4 -116 4 -109 0 -109C-4 -109 -4 -116 0 -116Z',
  'wink': 'M-9 -118Q0 -106 11 -119',
  'tongue': 'M-11 -117Q0 -112 11 -117',
  'doubt': 'M-7 -112L8 -115',
  blank: 'M-8 -113h16',
  'pleading': 'M-5 -112q5 -4 10 0',
  'sly': 'M-14 -121Q0 -101 14 -121Q0 -112 -14 -121Z',
  'meme-smirk': '', 'meme-snicker': '', 'meme-disgust': '', 'meme-puzzled': '', 'meme-dazed': '',
  'furious': 'M-14 -104Q-12 -122 0 -121Q12 -122 14 -104Q0 -111 -14 -104Z',
  'hatred': 'M-12 -108Q0 -118 12 -108L9 -107Q0 -111 -9 -107Z',
  'scornful': 'M-8 -111Q2 -112 10 -118M10 -118q3 0 3 3',
  'fierce': 'M-10 -117Q0 -115 10 -117Q7 -107 0 -107Q-7 -107 -10 -117Z',
  'despair': 'M-7 -108Q0 -116 7 -108',
  'gritted': 'M-12 -117H12Q13 -108 8 -108H-8Q-13 -108 -12 -117Z'
}
/** Eyes closed by emotion. */
const SHUT: Partial<Record<Actor['face'], string>> = {
  happy: 'M-26 -132Q-17 -143 -8 -132M8 -132Q17 -143 26 -132',
  'laugh': 'M-26 -132Q-17 -145 -8 -132M8 -132Q17 -145 26 -132',
  closed: 'M-26 -134Q-17 -127 -8 -134M8 -134Q17 -127 26 -134',
  'sleepy': 'M-26 -133h18M8 -133h18',
  pain: 'M-26 -140L-10 -133L-26 -127M26 -140L10 -133L26 -127',
  'sob': 'M-26 -140L-10 -133L-26 -127M26 -140L10 -133L26 -127',
  dizzy: 'M-24 -140l14 14M-10 -140l-14 14M10 -140l14 14M24 -140l-14 14',
  'tongue': 'M-26 -132Q-17 -143 -8 -132M8 -132Q17 -143 26 -132',
  'despair': 'M-26 -135Q-17 -129 -8 -135M8 -135Q17 -129 26 -135',
  'scornful': 'M-27 -134h20M7 -134h20M-19 -134q3 5 7 0M15 -134q3 5 7 0'
}
const HEART = 'M0 7C-14 -2 -10 -13 -4 -10Q0 -8 0 -5Q0 -8 4 -10C10 -13 14 -2 0 7Z'

const NOSE: Record<Look['nose'], string> = { small: 'M1 -124q2 2 0 3.5', high: 'M0 -132Q1 -126 3.5 -121.5L0 -120.5', round: 'M-3 -121.5q3 3.5 6 0' }
/** The mouth for a normal face; other emotions use their own mouths. */
const CALM: Record<Look['mouth'], string> = {
  small: 'M-5 -115Q0 -111 5 -115',
  wide: 'M-10 -116Q0 -108 10 -116',
  full: 'M-7 -114Q-4 -118 0 -115.5Q4 -118 7 -114Q0 -107 -7 -114Z',
  cat: 'M-8 -116Q-4 -111 0 -115Q4 -111 8 -116'
}

/** A meme-style eye: heavy upper lid, a side-glancing iris, eye-bag creases below. */
const memeEye = (x: number, open: number, look: number) => (
  <g transform={`translate(${x} -133)`}>
    <path d={`M-11 0Q0 ${-open * 1.5} 11 -1Q0 ${open} -11 0Z`} fill="#fff" {...line} strokeWidth={1.6} />
    <ellipse cx={look} rx={3.6} ry={Math.min(3.6, open * 0.7)} fill="#120a16" />
    <path d={`M-13 0Q0 ${-open * 1.7} 13 -2M-8 ${open * 0.7 + 3}Q0 ${open * 0.7 + 6} 9 ${open * 0.7 + 2}`} fill="none" {...line} strokeWidth={2.2} />
  </g>
)
const NOSTRILS = 'M-3 -134Q-3 -126 -9 -121Q-9 -116 -3 -119Q0 -116 3 -119Q9 -116 9 -121Q3 -126 3 -134'
const MEME: Partial<Record<Actor['face'], ReactNode>> = {
  'meme-smirk': (
    <>
      {memeEye(-17, 4.5, 5)}{memeEye(17, 4.5, 5)}
      <path d="M-30 -146Q-18 -150 -6 -141M30 -151Q18 -155 6 -141" fill="none" {...line} strokeWidth={3} />
      <path d="M-18 -116Q-2 -104 20 -120M-18 -116Q0 -112 20 -120M-21 -121q-1 5 4 8M23 -125q1 6 -5 9" fill="none" {...line} strokeWidth={2} />
    </>
  ),
  'meme-snicker': (
    <>
      {memeEye(-17, 3.5, 2)}{memeEye(17, 5, -2)}
      <path d="M-29 -143Q-18 -147 -7 -156M29 -143Q18 -147 7 -156M-3 -154q2 4 0 8M4 -154q-2 4 0 8" fill="none" {...line} strokeWidth={2.4} />
      <path d="M-17 -118Q0 -122 17 -118Q14 -100 0 -100Q-14 -100 -17 -118Z" fill="#5e1c2e" {...line} />
      <path d="M-15 -117Q0 -120 15 -117L13 -112Q0 -115 -13 -112Z" fill="#fff" {...line} strokeWidth={1.2} />
      <path d="M-20 -126Q-27 -118 -22 -108M20 -126Q27 -118 22 -108" fill="none" {...line} strokeWidth={1.4} />
    </>
  ),
  'meme-disgust': (
    <>
      {memeEye(-17, 4, 4)}{memeEye(17, 6, 4)}
      <path d="M-29 -146Q-18 -148 -7 -151M29 -156Q18 -158 7 -147" fill="none" {...line} strokeWidth={2.8} />
      <path d="M-13 -108Q-8 -119 2 -118Q11 -117 13 -111Q0 -112 -13 -108Z" fill="#5e1c2e" {...line} />
      <path d="M-9 -113Q0 -118 8 -114" fill="none" stroke="#fff" strokeWidth={2.4} />
      <path d="M-8 -103q8 3 15 0" fill="none" {...line} strokeWidth={1.4} />
    </>
  ),
  'meme-puzzled': (
    <>
      {memeEye(-17, 2.5, 3)}{memeEye(17, 9, -1)}
      <path d="M-30 -149L-6 -141M29 -154Q18 -162 7 -148M6 -145q4 -3 8 -2" fill="none" {...line} strokeWidth={3} />
      <path d="M-11 -108Q-6 -118 3 -117Q11 -115 10 -108Q0 -113 -11 -108Z" fill="#5e1c2e" {...line} />
    </>
  ),
  'meme-dazed': (
    <>
      {memeEye(-17, 6, -4)}{memeEye(17, 6, 5)}
      <path d="M-28 -148Q-18 -157 -8 -151M28 -144Q18 -150 8 -147" fill="none" {...line} strokeWidth={2.4} />
      <path d="M-10 -117Q0 -122 11 -115Q10 -101 0 -102Q-10 -104 -10 -117Z" fill="#5e1c2e" {...line} />
      <path d="M-5 -106Q1 -111 7 -106Q4 -96 -1 -97Q-5 -99 -5 -106Z" fill="#ff8f9f" {...line} strokeWidth={1.4} />
    </>
  )
}

function Face({ face, look }: { face: Actor['face']; look: Look }) {
  const calm = face === 'normal'
  const lips = calm && look.mouth === 'full'
  const open = ['happy', 'scared', 'cry', 'angry', 'surprised', 'laugh', 'sob', 'love', 'sleepy', 'sly', 'furious', 'hatred', 'fierce'].includes(face)
  const rosy = face === 'shy' ? 0.8 : face === 'happy' || face === 'laugh' || face === 'love' ? 0.5 : 0.28
  if (MEME[face]) {
    return (
      <g>
        <g fill="#ff7d8e" opacity={0.35}><circle cx={-27} cy={-118} r={6} /><circle cx={27} cy={-118} r={6} /></g>
        <path d={NOSTRILS} fill="none" {...line} strokeWidth={1.6} />
        {MEME[face]}
      </g>
    )
  }
  return (
    <g>
      {/* A thick beard covers the cheeks, so no blush. */}
      {(look.blush !== 'off' || face === 'shy') && look.beard !== 'chinstrap' && look.beard !== 'long' && <g fill="#ff7d8e" opacity={rosy}><ellipse cx={-24} cy={-119} rx={7.5} ry={4} /><ellipse cx={24} cy={-119} rx={7.5} ry={4} /></g>}
      {face === 'love' ? (
        <g fill="#ff4d6d" {...line} strokeWidth={1.6}><path d={HEART} transform="translate(-17 -133)" /><path d={HEART} transform="translate(17 -133)" /></g>
      ) : face === 'blank' ? (
        <g fill={INK}><circle cx={-17} cy={-133} r={3} /><circle cx={17} cy={-133} r={3} /></g>
      ) : face === 'wink' ? (
        <><g className="dm-blink"><Eye x={-17} face={face} look={look} /></g><path d="M8 -132Q17 -142 26 -132" fill="none" {...line} strokeWidth={3} /></>
      ) : SHUT[face] ? (
        <path d={SHUT[face]} fill="none" {...line} strokeWidth={3} />
      ) : (
        <g className="dm-blink"><Eye x={-17} face={face} look={look} /><Eye x={17} face={face} look={look} /></g>
      )}
      <path d={BROWS[face]} fill="none" {...line} strokeWidth={look.gender === 'female' ? 1.7 : 3} />
      <path d={NOSE[look.nose] ?? NOSE.small} fill="none" {...line} strokeWidth={1.4} />
      <path d={calm ? (CALM[look.mouth] ?? CALM.small) : MOUTHS[face]} fill={face === 'gritted' ? '#fff' : open ? '#8a2f45' : lips ? '#d9606f' : 'none'} {...line} strokeWidth={lips ? 1.3 : 1.9} />
      {face === 'happy' && <path d="M-6 -108Q0 -113 6 -108Q0 -104 -6 -108Z" fill="#ff8f9f" />}
      {face === 'scared' && <path d="M31 -158q8 12 0 15q-8 -3 0 -15z" fill="#aee3ff" {...line} strokeWidth={1.4} />}
      {face === 'cry' && <path d="M-25 -124q-6 12 0 14q6 -2 0 -14zM25 -124q-6 12 0 14q6 -2 0 -14z" fill="#9fdcff" {...line} strokeWidth={1.2} />}
      {face === 'sob' && <path d="M-24 -128q-9 20 -4 32q6 2 7 -2q-4 -14 3 -29zM24 -128q9 20 4 32q-6 2 -7 -2q4 -14 -3 -29z" fill="#9fdcff" {...line} strokeWidth={1.2} />}
      {face === 'laugh' && <path d="M-9 -106Q0 -113 9 -106Q0 -101 -9 -106Z" fill="#ff8f9f" />}
      {face === 'sleepy' && <path d="M40 -172h10l-10 11h10M54 -190h7l-7 8h7" fill="none" stroke="#4a63c8" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />}
      {face === 'furious' && <><path d="M-36 -150C-36 -189 36 -189 36 -150Q0 -140 -36 -150Z" fill="#e5484d" opacity={0.35} /><path d="M22 -172l6 6l6 -6M36 -160l-6 -6l-6 6M-52 -170q-8 -8 0 -14q-2 8 6 9M52 -176q8 -8 0 -14q2 8 -6 9" fill="none" stroke="#e5484d" strokeWidth={3} strokeLinecap="round" /></>}
      {face === 'hatred' && <><path d="M-35 -152Q0 -168 35 -152L33 -134Q0 -150 -33 -134Z" fill="#2a1040" opacity={0.45} /><g fill="#ff2d3d"><circle cx={-16} cy={-132} r={2.4} /><circle cx={16} cy={-132} r={2.4} /></g></>}
      {face === 'fierce' && <g fill="#ff7a1a" stroke="#c43b00" strokeWidth={1}><path d="M-17 -125c-8 -2 -7 -10 -3 -14q0 5 3 5q-1 -6 4 -10q-1 6 3 9q4 8 -7 10zM17 -125c-8 -2 -7 -10 -3 -14q0 5 3 5q-1 -6 4 -10q-1 6 3 9q4 8 -7 10z" /></g>}
      {face === 'despair' && <path d="M-30 -172v14M-23 -175v18M-16 -176v14" stroke="#5b6fb5" strokeWidth={2.2} strokeLinecap="round" opacity={0.8} />}
      {face === 'gritted' && <><path d="M-12 -112.5H12M-6 -117v9M0 -117v9M6 -117v9" stroke={INK} strokeWidth={1.2} /><path d="M31 -158q8 12 0 15q-8 -3 0 -15z" fill="#aee3ff" {...line} strokeWidth={1.4} /></>}
      {face === 'tongue' && <path d="M-6 -114Q-7 -101 0 -101Q7 -101 6 -114ZM0 -113v7" fill="#ff8f9f" {...line} strokeWidth={1.5} />}
      {face === 'pleading' && <g fill="#fff"><circle cx={-20} cy={-130} r={3.4} /><circle cx={14} cy={-130} r={3.4} /><circle cx={-12} cy={-138} r={2} /><circle cx={22} cy={-138} r={2} /></g>}
      {face === 'doubt' && <path d="M-27 -139h20M7 -139h20" stroke={look.skin} strokeWidth={7} />}
      {face === 'angry' && <path d="M24 -170l5 5l5 -5M34 -160l-5 -5l-5 5" fill="none" stroke="#e5484d" strokeWidth={2.6} strokeLinecap="round" />}
    </g>
  )
}

const BANGS: Record<Exclude<Look['hair'], 'bald'>, string> = {
  messy: 'M-37 -128C-50 -168 -30 -188 -8 -188L-3 -197L3 -189L12 -194L13 -187C36 -184 48 -162 37 -128L33 -144L29 -137C29 -150 24 -160 18 -164C16 -154 5 -147 -9 -147C-2 -152 2 -158 2 -163C-7 -154 -17 -151 -27 -152L-22 -157C-29 -153 -32 -143 -33 -134Z',
  long: 'M-39 -100C-47 -140 -48 -190 0 -190C48 -190 47 -140 39 -100C34 -116 33 -128 31 -142C26 -152 12 -158 4 -172C0 -158 -12 -148 -29 -144C-31 -128 -33 -112 -39 -100Z',
  bob: 'M-38 -112C-48 -150 -44 -189 0 -189C44 -189 48 -150 38 -112L31 -122L30 -148Q22 -145 16 -151Q10 -146 3 -150Q-6 -144 -13 -150Q-21 -145 -30 -148L-31 -122Z',
  quiff: 'M-37 -130L-52 -156L-39 -157L-50 -182L-29 -177L-30 -200L-11 -187L-2 -208L9 -188L28 -203L26 -183L49 -186L39 -166L53 -154L37 -130L32 -150L24 -143L18 -164L8 -147L2 -166L-10 -148L-14 -165L-26 -145L-30 -157Z',
  'ponytail': 'M-37 -126C-48 -170 -34 -189 0 -189C34 -189 48 -170 37 -126C33 -140 33 -150 26 -158C14 -148 -2 -146 -14 -150C-8 -154 -4 -158 -2 -163C-12 -154 -22 -152 -28 -153C-33 -146 -34 -136 -37 -126Z',
  bun: 'M-36 -132C-46 -170 -30 -187 0 -187C30 -187 46 -170 36 -132C32 -154 20 -166 4 -168C-12 -166 -30 -154 -36 -132Z',
  'ivy-league': 'M-36 -136C-42 -170 -32 -186 -8 -189C14 -198 42 -184 39 -158C40 -148 38 -142 36 -136L33 -153C27 -164 14 -168 0 -165C-12 -161 -21 -164 -23 -171C-26 -161 -31 -154 -33 -138Z',
  'side-part': 'M-37 -130C-48 -176 -24 -192 4 -191C36 -193 49 -168 37 -130L33 -147C29 -155 22 -151 15 -148C3 -146 -11 -155 -19 -172C-22 -162 -28 -157 -32 -150L-33 -134Z',
  'two-block': 'M-39 -136C-46 -180 -26 -193 0 -193C26 -193 46 -180 39 -136L32 -143C29 -147 25 -148 21 -146C13 -147 6 -155 4 -165C0 -153 -10 -143 -23 -143C-28 -143 -31 -141 -33 -139Z',
  undercut: 'M-30 -158C-40 -190 -12 -206 14 -199C36 -197 42 -178 31 -158C22 -170 10 -174 -4 -172C-16 -172 -24 -166 -30 -158Z',
  mullet: 'M-37 -128C-48 -170 -30 -190 0 -190C32 -190 48 -170 37 -128L32 -148L26 -140L20 -160L10 -146L4 -162L-8 -147L-12 -160L-24 -146L-28 -156L-33 -134Z',
  curly: 'M-37 -134a10 10 0 0 1 -4 -18a11 11 0 0 1 6 -20a12 12 0 0 1 17 -13a13 13 0 0 1 22 -2a12 12 0 0 1 20 8a11 11 0 0 1 12 18a10 10 0 0 1 -1 27a9 9 0 0 1 -5 -13a9 9 0 0 1 -10 -11a10 10 0 0 1 -15 -2a10 10 0 0 1 -15 1a9 9 0 0 1 -13 5a9 9 0 0 1 -10 10a9 9 0 0 1 -4 10Z',
  layer: 'M-40 -96C-50 -150 -46 -191 0 -191C46 -191 50 -150 40 -96C34 -108 37 -118 32 -126C33 -148 14 -153 2 -176C-8 -154 -32 -148 -32 -126C-37 -118 -34 -108 -40 -96Z',
  wolf: 'M-40 -108C-52 -160 -40 -192 0 -192C40 -192 52 -160 40 -108L33 -128L36 -134L27 -156L19 -145L12 -162L3 -146L-5 -162L-14 -146L-21 -158L-31 -136L-33 -140L-33 -126Z',
  hime: 'M-41 -104L-41 -150C-43 -193 43 -193 41 -150L41 -104L27 -104L28 -148Q0 -143 -28 -148L-27 -104Z',
  'wavy': 'M-40 -98C-52 -108 -36 -118 -44 -132C-52 -176 -28 -192 4 -191C40 -192 52 -168 42 -136C50 -120 34 -112 40 -98C28 -104 36 -118 32 -130C34 -148 20 -150 10 -148C-4 -150 -12 -158 -17 -170C-22 -158 -34 -150 -32 -130C-28 -116 -40 -108 -40 -98Z',
  pixie: 'M-38 -116C-52 -170 -30 -192 2 -191C36 -192 50 -166 38 -120L34 -142C31 -152 25 -155 17 -157C4 -146 -16 -145 -30 -141L-32 -128Z',
  'pigtails': 'M-37 -130C-48 -174 -30 -189 0 -189C30 -189 48 -174 37 -130L32 -150Q22 -145 15 -152Q8 -146 0 -153Q-8 -146 -15 -152Q-22 -145 -32 -150Z'
}
const LONG_BACK = 'M-40 -150C-46 -196 46 -196 40 -150C48 -112 50 -86 44 -60Q22 -68 0 -64Q-22 -68 -44 -60C-50 -86 -48 -112 -40 -150Z'
const BEHIND: Partial<Record<Look['hair'], string>> = {
  layer: LONG_BACK,
  hime: LONG_BACK,
  mullet: 'M-36 -150C-44 -190 44 -190 36 -150L42 -108L52 -94L35 -100L30 -88L21 -108L-21 -108L-30 -88L-35 -100L-52 -94L-42 -108Z',
  wolf: 'M-40 -150C-46 -196 46 -196 40 -150L46 -118L60 -104L45 -106L53 -76L35 -92L28 -70L17 -100L-17 -100L-28 -70L-35 -92L-53 -76L-45 -106L-60 -104L-46 -118Z',
  'wavy': 'M-40 -150C-46 -196 46 -196 40 -150C58 -134 40 -120 52 -106C64 -92 44 -84 52 -66C40 -58 30 -70 22 -62C14 -72 6 -62 0 -66C-6 -62 -14 -72 -22 -62C-30 -70 -40 -58 -52 -66C-44 -84 -64 -92 -52 -106C-40 -120 -58 -134 -40 -150Z',
  'pigtails': 'M-32 -150C-58 -146 -66 -116 -60 -92C-58 -82 -62 -74 -68 -68C-50 -66 -40 -84 -42 -98C-44 -118 -36 -132 -28 -136ZM32 -150C58 -146 66 -116 60 -92C58 -82 62 -74 68 -68C50 -66 40 -84 42 -98C44 -118 36 -132 28 -136Z',
  long: 'M-40 -150C-46 -196 46 -196 40 -150C48 -112 52 -88 46 -62Q36 -70 34 -62Q28 -74 20 -68L-20 -68Q-28 -74 -34 -62Q-36 -70 -46 -62C-52 -88 -48 -112 -40 -150Z',
  bob: 'M-40 -150C-46 -196 46 -196 40 -150L45 -112Q34 -101 22 -110L-22 -110Q-34 -101 -45 -112Z',
  'ponytail': 'M26 -176C58 -190 72 -160 66 -132C63 -116 72 -102 78 -92C54 -96 46 -116 48 -134C50 -150 42 -158 32 -158Z'
}

function Hair({ look }: { look: Look }) {
  if (look.hair === 'bald') return <path d="M-20 -171Q-6 -179 12 -175" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
  return (
    <g>
      {/* Undercut: sides shaved close, leaving only a faint hairline. */}
      {look.hair === 'undercut' && <path d="M-36 -138C-40 -166 -24 -178 0 -178C24 -178 40 -166 36 -138L31 -154Q16 -166 -2 -164Q-20 -164 -31 -154Z" fill={look.hairColor} opacity={0.45} />}
      {look.hair === 'pigtails' && <path d="M-40 -140l-9 5M40 -140l9 5" stroke="#e5688a" strokeWidth={6} strokeLinecap="round" />}
      {look.hair === 'bun' && <><circle cy={-195} r={17} fill={look.hairColor} {...line} /><path d="M-10 -201Q0 -209 10 -201" fill="none" stroke={tint(look.hairColor, 0.3)} strokeWidth={3} strokeLinecap="round" /></>}
      <path d={BANGS[look.hair]} fill={look.hairColor} {...line} />
      {/* Highlight streaks and hair strands. */}
      <path d="M-27 -171Q-8 -185 14 -180M20 -177Q26 -173 29 -168" fill="none" stroke={tint(look.hairColor, 0.32)} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M-30 -160Q-24 -174 -10 -178M8 -176Q20 -168 24 -156M-2 -180Q2 -172 0 -166" fill="none" stroke={tint(look.hairColor, -0.5)} strokeWidth={1.3} strokeLinecap="round" />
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
const WIDE: Record<Look['build'], number> = { slim: 0.86, medium: 1, stocky: 1.24 }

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
  const body = `scale(${WIDE[look.build] ?? 1} ${tall})`
  // Height only stretches the body and legs; the head keeps its size, raised along with the neck.
  const head = `translate(0 ${-105 * (tall - 1)})`
  const [turn, nod] = act === 'phone' ? [0, 8] : (GAZE[pose] ?? [0, 0])
  // Turning sideways pushes the features to one side and narrows them a little.
  const gaze = turn || nod ? `translate(${turn} ${nod}) scale(${turn ? 0.88 : 1} 1)` : undefined
  const ear = (s: number, x: number) => <g key={s}><ellipse cx={x} cy={-132} rx={6.5} ry={9} fill={look.skin} {...line} /><path d={`M${x} -136q${s * 3} 4 0 8`} fill="none" stroke={skinShade} strokeWidth={1.5} /></g>
  return (
    <g className={act && `dm-act-${act}`}>
    <g className="dm-whole">
    <g transform={TILT[pose]}>
      {look.extra === 'wings' && <g fill="#fdfbff" {...line} transform={body}><path d={WING} /><path d={WING} transform="scale(-1 1)" /></g>}
      {BEHIND[look.hair] && <g className="dm-head"><path d={BEHIND[look.hair]} transform={head} fill={tint(look.hairColor, -0.2)} {...line} /></g>}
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
      {!turn && [-1, 1].map((s) => ear(s, s * 36))}
      <path d="M-36 -150C-37 -126 -28 -112 -12 -106Q0 -101 12 -106C28 -112 37 -126 36 -150C36 -189 -36 -189 -36 -150Z" fill={look.skin} {...line} />
      {look.hair !== 'bald' && <path d="M-35 -150C-34 -182 34 -182 35 -150L28 -146Q18 -158 4 -154Q-12 -142 -30 -145Z" fill={skinShade} opacity={0.55} />}
      <path d="M33 -136Q32 -116 12 -106Q26 -118 27 -134Z" fill={skinShade} opacity={0.5} />
      {/* A side-turned face shows only the far ear, set back inside. */}
      {turn !== 0 && ear(-Math.sign(turn), -Math.sign(turn) * 29)}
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
