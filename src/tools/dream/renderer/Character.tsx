/**
 * A chibi character: 200 units tall, origin between the feet. Cartoon shading: base colour, dark areas, highlights,
 * thin outline. Arms and legs are built from joints so changing pose needs no redrawing.
 */
import { useId, useMemo, type ReactNode } from 'react'
import { cleanSvg } from '../shared/svg'
import type { Actor, Limbs, Look, Role } from '../shared/types'
import { Beard, Mustache } from './Beard'
import { between, buildOf, type P } from './body'
import { Face } from './Face'
import { Ear, Head } from './faceParts'
import { bareFront, Hair, HairBehind } from './Hair'
import { INK, line, tint } from './ink'
import { Arm, Cane, Leg } from './Limbs'
import { dressed, type Dressed } from './outfit'
import { PairFx, PairHeld } from './PairProps'
import { isPair, PAIRS, sideOf, TALL } from './pairs'
import { BANG, Canopy, FrontProp, HeldProp, PROP_FX, PROP_LIMBS, Streak, Vehicle } from './Props'
import { Torso } from './Torso'
import { Waist } from './Bottoms'

type Pose = Actor['pose']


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
  'wave-hello': { pose: 'wave' },
  'clap': { arms: [[[-26, -78], [-5, -86]], [[26, -78], [5, -86]]] },
  'shrug': { arms: [[[-30, -78], [-48, -86]], [[30, -78], [48, -86]]] },
  'giggle': { arms: [[[-31, -76], [-8, -72]], [[31, -76], [8, -72]]] },
  'cheer': { pose: 'hands-up' },
  'stomp': { pose: 'hands-on-hips' },
  'punch-rapid': { pose: 'punch' },
  'sway': { pose: 'hands-on-hips' }
}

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

const WING = 'M10 -86C40 -138 86 -138 96 -108C86 -110 82 -104 84 -96C74 -102 68 -96 70 -86C60 -92 52 -86 54 -76C40 -82 22 -74 10 -68Z'

/** Tops that leave the waist bare: the waistband or skirt is drawn over the torso instead of under it. */
const TUCKED: Look['top'][] = ['croptop', 'bra', 'bikini', 'shirtless', 'tattoo', 'tube', 'halter', 'micro-bikini', 'swimsuit']
/** The elderly stand with slightly bowed knees. */
const OLD_LEGS: Limbs = [[[-13, -35], [-11, -10]], [[13, -35], [11, -10]]]
/** Riding seen from the side: both knees forward over the tank, feet up on the footpeg (far leg, near leg). */
const RIDE_LEGS: Limbs = [[[24, -54], [16, -33]], [[30, -52], [22, -31]]]
/** On a vehicle the body below this line is hidden: inside the car only the upper body shows, on the motorbike long skirts stop at the seat. */
const SEAT_LINE: Partial<Record<NonNullable<Actor['act']>, number>> = { 'drive': -30, 'ride': -48 }

function Neck({ look }: { look: Dressed }) {
  const shade = tint(look.skin, -0.2)
  if (look.build === 'muscular' || look.build === 'athletic') return <path d="M-8.5 -112h17v11q-8.5 6 -17 0Z" fill={shade} {...line} strokeWidth={1.6} />
  if (look.build !== 'elderly') return <path d="M-6 -112h12v11q-6 5 -12 0Z" fill={shade} {...line} strokeWidth={1.6} />
  // A thin neck with its tendons showing.
  return (
    <g>
      <path d="M-5 -112h10v11q-5 4 -10 0Z" fill={shade} {...line} strokeWidth={1.6} />
      <path d="M-3 -109l1.5 7M3 -109l-1.5 7" fill="none" stroke={tint(look.skin, -0.4)} strokeWidth={1} strokeLinecap="round" />
    </g>
  )
}

function Body({ look: saved, actor }: { look: Look; actor: Actor }) {
  const look = dressed(saved)
  const { face, act } = actor
  const pair = isPair(act) ? sideOf(act, actor.pair) : undefined
  const acting = act ? (pair ?? ACT_LIMBS[act] ?? PROP_LIMBS[act]) : undefined
  const pose = act ? (acting?.pose ?? 'stand') : actor.pose
  const free = act ? acting?.arms : actor.arms
  const [leftArm, rightArm] = free ? fit(free, 15, -96, pair ? 34 : 28) : ARMS[pose]
  const old = look.build === 'elderly'
  const clip = `seat${useId().replace(/\W/g, '')}`
  const seat = act && SEAT_LINE[act]
  const [leftLeg, rightLeg] = actor.legs && !act ? fit(actor.legs, 9, -60, 32) : old && LEGS[pose] === STAND ? OLD_LEGS : LEGS[pose]
  const skinShade = tint(look.skin, -0.2)
  const tall = TALL[look.height] ?? 1
  const body = `scale(${buildOf(look).wide} ${tall})`
  // Height only stretches the body and legs; the head keeps its size, raised along with the neck.
  // The elderly stoop: the head sinks between the shoulders and the gaze drops a little.
  const buried = isPair(act) && PAIRS[act].buried ? actor.pair : undefined
  const head = `translate(0 ${-105 * (tall * (buried?.lift ?? 1) - 1) + (old ? 6 : 0)})`
  const [turn, nod] = pair ? [pair.turn, 0] : act === 'phone' || act === 'book' ? [0, 8] : act === 'drive' || act === 'ride' ? [7, 0] : (GAZE[pose] ?? [0, old ? 2 : 0])
  // Turning sideways pushes the features to one side and narrows them a little.
  const gaze = turn || nod ? `translate(${turn} ${nod}) scale(${turn ? 0.88 : 1} 1)` : undefined
  return (
    <g className={act && `dm-act-${act}${actor.pair ? ` dm-side-${actor.pair.side}` : ''}`}>
    <g className="dm-whole">
    <g transform={TILT[pose]}>
      {look.extra === 'wings' && <g fill="#fdfbff" {...line} transform={body}><path d={WING} /><path d={WING} transform="scale(-1 1)" /></g>}
      <g className="dm-head"><g transform={head}><HairBehind look={look} /></g></g>
      {seat !== undefined && <clipPath id={clip} clipPathUnits="userSpaceOnUse"><rect x={-200} y={-400} width={400} height={400 + seat} /></clipPath>}
      {act === 'ride' && <g transform={body}><Leg side={1} knee={RIDE_LEGS[0][0]} ankle={RIDE_LEGS[0][1]} look={look} /></g>}
      {!buried && <g transform={body} clipPath={seat !== undefined ? `url(#${clip})` : undefined}>
      {act !== 'drive' && act !== 'ride' && (
        <>
          <Leg side={-1} knee={leftLeg[0]} ankle={leftLeg[1]} look={look} />
          <g className="dm-leg-r"><Leg side={1} knee={rightLeg[0]} ankle={rightLeg[1]} look={look} /></g>
        </>
      )}
      {!TUCKED.includes(look.top) && <Waist look={look} />}
      <Neck look={look} />
      <Torso look={look} />
      {TUCKED.includes(look.top) && <Waist look={look} />}
      {old && pose === 'stand' && !free && <Cane hand={rightArm[1]} />}
      <g className="dm-arm-l"><Arm side={-1} elbow={leftArm[0]} hand={leftArm[1]} look={look} /></g>
      <g className="dm-arm-r">{act && <HeldProp act={act} hand={rightArm[1]} />}{isPair(act) && <PairHeld act={act} side={actor.pair?.side} hand={rightArm[1]} />}<Arm side={1} elbow={rightArm[0]} hand={rightArm[1]} look={look} pointing={pair ? pair.point : pose === 'point' && !free} /></g>
      </g>}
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
      {act && <g transform={body}><Vehicle act={act} color={act === 'ride' ? '#3d7bd9' : '#e0524a'} /></g>}
      {/* The near leg rests on the footpeg in front of the motorbike. */}
      {act === 'ride' && <g transform={body}><Leg side={1} knee={RIDE_LEGS[1][0]} ankle={RIDE_LEGS[1][1]} look={look} /></g>}
      {act && (
        <g transform={body}>
          <FrontProp act={act} />
          {act === 'umbrella' && <Canopy hand={rightArm[1]} color="#e86a8a" />}
          {act === 'phone' && (
            <>
              <g className="dm-thumb-l"><ellipse cx={-8} cy={-77} rx={5} ry={4} fill={look.skin} {...line} strokeWidth={1.5} /></g>
              <g className="dm-thumb-r"><ellipse cx={8} cy={-77} rx={5} ry={4} fill={look.skin} {...line} strokeWidth={1.5} /></g>
            </>
          )}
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
      {!actor.act && WIND[actor.pose] && <Streak d={WIND[actor.pose]!} className="dm-pulse" opacity={0.85} />}
      <g className={MOVE_CLASS[move]} style={{ animationDelay: `${delay}s` }}>
        <g transform={actor.spin ? `rotate(${actor.spin} 0 -90)` : undefined}>
          {role.art ? <Drawn art={actor.art || role.art} tilt={actor.art ? undefined : ART_TILT[actor.pose]} /> : <Body look={role.look} actor={actor} />}
        </g>
      </g>
      {actor.act && (FX[actor.act] ?? PROP_FX[actor.act]) && <g className={`dm-act-${actor.act}`}>{FX[actor.act] ?? PROP_FX[actor.act]}</g>}
      {isPair(actor.act) && actor.pair && <g className={`dm-act-${actor.act} dm-side-${actor.pair.side}`}><PairFx act={actor.act} at={actor.pair} look={role.art ? undefined : role.look} /></g>}
    </g>
  )
}
