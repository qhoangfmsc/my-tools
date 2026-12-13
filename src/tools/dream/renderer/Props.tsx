/**
 * Action poses with an object: what the arms do, the object itself (held in the right hand so it swings with the arm,
 * in front of the body, or a vehicle round the seated body) and small effects. Motion lives in dream.css.
 * Body coordinates: shoulders (±15, -96), hands around y -60..-130, head centre about (0, -140), feet at y 0.
 */
import type { ReactNode } from 'react'
import type { Actor, Limbs } from '../shared/types'
import { INK, line, tint } from './ink'

type Act = NonNullable<Actor['act']>

/** Pose and arm joints ([elbow, hand] left and right) of each object pose. */
export const PROP_LIMBS: Partial<Record<Act, { pose?: Actor['pose']; arms?: Limbs }>> = {
  'phone': { arms: [[[-27, -76], [-8, -80]], [[27, -76], [8, -80]]] },
  'drive': { pose: 'sit', arms: [[[-12, -76], [18, -88]], [[34, -80], [34, -90]]] },
  'ride': { pose: 'sit', arms: [[[-4, -80], [28, -90]], [[36, -82], [38, -92]]] },
  'bat': { arms: [[[-4, -84], [18, -98]], [[34, -88], [26, -100]]] },
  'sword': { arms: [[[-27, -80], [-28, -60]], [[38, -92], [54, -104]]] },
  'umbrella': { arms: [[[-27, -80], [-28, -60]], [[34, -80], [36, -98]]] },
  'guitar': { arms: [[[-34, -84], [-30, -98]], [[26, -78], [10, -68]]] },
  'book': { arms: [[[-26, -76], [-12, -86]], [[26, -76], [12, -86]]] },
  'drink': { arms: [[[-27, -80], [-28, -60]], [[38, -68], [32, -82]]] }
}

/** Impact star, used for punches, stomps and high fives. */
export const BANG = 'M0 -17L4 -6L15 -10L8 0L17 7L5 7L3 18L-3 7L-14 12L-8 1L-17 -6L-5 -6Z'

/** Something held in the right hand, drawn inside the right arm's group so it moves with the arm. */
export function HeldProp({ act, hand }: { act: Act; hand: [number, number] }) {
  const [x, y] = hand
  switch (act) {
    case 'bat':
      return <path d={`M${x - 2} ${y + 4}L${x + 24} ${y - 50}`} stroke={INK} strokeWidth={8} strokeLinecap="round" />
    case 'sword':
      return (
        <g>
          <path d={`M${x} ${y}L${x + 18} ${y - 60}`} stroke={INK} strokeWidth={6.4} strokeLinecap="round" />
          <path d={`M${x} ${y}L${x + 18} ${y - 60}`} stroke="#dfe6ee" strokeWidth={3.6} strokeLinecap="round" />
          <path d={`M${x - 9} ${y - 5}L${x + 9} ${y + 1}`} stroke="#c9a24a" strokeWidth={3.4} strokeLinecap="round" />
          <path d={`M${x} ${y}L${x - 2} ${y + 8}`} stroke="#5a3a28" strokeWidth={3.4} strokeLinecap="round" />
        </g>
      )
    case 'umbrella':
      return <path d={`M${x + 3} ${y - 4}L${x + 8} ${y - 126}M${x + 3} ${y + 4}q-1 6 -6 6q-4 0 -4 -4`} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
    case 'drink':
      return (
        <g>
          <path d={`M${x - 5} ${y - 12}H${x + 6}L${x + 5} ${y + 2}Q${x + 5} ${y + 4} ${x + 3} ${y + 4}H${x - 2}Q${x - 4} ${y + 4} ${x - 4} ${y + 2}Z`} fill="#f4f1ec" {...line} strokeWidth={1.6} />
          <path d={`M${x + 6} ${y - 8}q5 0 5 4q0 4 -5 4`} fill="none" {...line} strokeWidth={1.6} />
          <path d={`M${x - 4.5} ${y - 6}H${x + 5.5}`} stroke="#8a5a32" strokeWidth={2.4} />
        </g>
      )
    default:
      return null
  }
}

/** The canopy of the umbrella, drawn after the head so the hair does not cover it. */
export function Canopy({ hand, color }: { hand: [number, number]; color: string }) {
  const [x, y] = [hand[0] + 8, hand[1] - 126]
  return (
    <g>
      <path d={`M${x - 58} ${y + 22}Q${x - 52} ${y - 18} ${x} ${y - 22}Q${x + 52} ${y - 18} ${x + 58} ${y + 22}Q${x + 44} ${y + 14} ${x + 29} ${y + 22}Q${x + 15} ${y + 14} ${x} ${y + 22}Q${x - 15} ${y + 14} ${x - 29} ${y + 22}Q${x - 44} ${y + 14} ${x - 58} ${y + 22}Z`} fill={color} {...line} />
      <path d={`M${x} ${y - 22}Q${x - 14} ${y - 6} ${x - 29} ${y + 22}M${x} ${y - 22}V${y + 22}M${x} ${y - 22}Q${x + 14} ${y - 6} ${x + 29} ${y + 22}`} fill="none" stroke={tint(color, -0.35)} strokeWidth={1.4} />
      <path d={`M${x} ${y - 22}v-6`} stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
    </g>
  )
}

/** Objects held in front of the body with both hands. */
export function FrontProp({ act }: { act: Act }) {
  if (act === 'guitar') {
    return (
      <g>
        <g transform="rotate(24 2 -70)">
          <rect x={-46} y={-73.5} width={36} height={7} rx={1.5} fill="#5a3a28" {...line} strokeWidth={1.6} />
          <path d="M-46 -76h-9v13h9Z" fill="#3a2a22" {...line} strokeWidth={1.4} />
          <path d="M-12 -70C-12 -84 4 -86 8 -80C14 -86 26 -82 26 -70C26 -58 14 -54 8 -60C4 -54 -12 -56 -12 -70Z" fill="#d98a3c" {...line} />
          <circle cx={4} cy={-70} r={4} fill="#3a2a22" />
          <path d="M-44 -71.5H18M-44 -68.5H18" stroke="#f4f1ec" strokeWidth={0.6} />
          <rect x={16} y={-74} width={3} height={8} fill="#3a2a22" />
        </g>
      </g>
    )
  }
  if (act === 'book') {
    return (
      <g>
        <path d="M0 -76Q-10 -80 -20 -77V-95Q-10 -98 0 -94Q10 -98 20 -95V-77Q10 -80 0 -76Z" fill="#c8384a" {...line} />
        <path d="M0 -78Q-9 -82 -18 -79V-95Q-9 -97 0 -94Q9 -97 18 -95V-79Q9 -82 0 -78Z" fill="#fdfbf4" {...line} strokeWidth={1.4} />
        <path d="M-15 -90h11M-15 -86h11M-15 -82h9M4 -90h11M4 -86h11M4 -82h9" stroke="#b8b0a6" strokeWidth={1} />
        <path className="dm-page" d="M0 -94Q9 -97 18 -95V-79Q9 -82 0 -78Z" fill="#f4efe4" {...line} strokeWidth={1.2} />
      </g>
    )
  }
  if (act === 'phone') {
    return (
      <g>
        <rect x={-10} y={-98} width={20} height={30} rx={4} fill="#2f3650" {...line} />
        <rect className="dm-screen" x={-7} y={-95} width={14} height={23} rx={2} fill="#bfe6ff" />
      </g>
    )
  }
  return null
}

const wheel = (x: number, y: number, r: number) => (
  <g key={x}>
    <circle cx={x} cy={y} r={r} fill="#2a2630" {...line} />
    <circle cx={x} cy={y} r={r * 0.5} fill="#c9cbd3" {...line} strokeWidth={1.4} />
    <path className="dm-wheel" d={`M${x - r * 0.45} ${y}H${x + r * 0.45}M${x} ${y - r * 0.45}V${y + r * 0.45}`} stroke={INK} strokeWidth={1.4} />
  </g>
)

/**
 * The car or motorbike round a seated character, seen from the side, facing right. Drawn in the seated pose's frame,
 * which sits 14 lower than the ground, so the wheels rest on y -14.
 */
export function Vehicle({ act, color }: { act: Act; color: string }) {
  if (act === 'drive') {
    return (
      <g className="dm-ride">
        <path d="M28 -88L14 -64" stroke="#bfe6ff" strokeWidth={3} opacity={0.8} />
        <path d="M30 -90L16 -64" fill="none" {...line} strokeWidth={1.8} />
        <ellipse cx={28} cy={-88} rx={3} ry={9} transform="rotate(24 28 -88)" fill="none" stroke={INK} strokeWidth={3} />
        <path d="M-40 -24H44V-14H-40Z" fill="#2a2630" />
        <path d="M-82 -52Q-84 -66 -66 -67H-34Q-22 -67 -14 -62H44Q66 -62 78 -54Q88 -48 86 -34V-28Q86 -22 80 -22H-78Q-84 -22 -84 -30Z" fill={color} {...line} />
        <path d="M-14 -62L-10 -28M-4 -54h8M60 -54Q70 -54 76 -48" fill="none" stroke={tint(color, -0.35)} strokeWidth={1.6} strokeLinecap="round" />
        <path d="M78 -46h7v6h-7Z" fill="#ffe9a8" {...line} strokeWidth={1.4} />
        {wheel(-52, -28, 14)}
        {wheel(56, -28, 14)}
      </g>
    )
  }
  if (act === 'ride') {
    return (
      <g className="dm-ride">
        <path d="M52 -28L36 -84M30 -86H42" fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
        <path d="M-6 -44H34L40 -34H-2Z" fill="#6b6f7a" {...line} strokeWidth={1.6} />
        <path d="M-46 -48Q-30 -60 -6 -58L12 -64Q30 -70 40 -58L46 -48Q30 -42 16 -44H-36Q-44 -44 -46 -48Z" fill={color} {...line} />
        <path d="M-40 -50Q-24 -56 -4 -55" fill="none" stroke={tint(color, 0.4)} strokeWidth={2} strokeLinecap="round" />
        <path d="M-44 -36H-74" stroke="#9aa1ad" strokeWidth={4} strokeLinecap="round" />
        <path d="M10 -21H32" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <circle cx={44} cy={-72} r={4} fill="#ffe9a8" {...line} strokeWidth={1.4} />
        {wheel(-48, -30, 16)}
        {wheel(52, -30, 16)}
      </g>
    )
  }
  return null
}

const notes = (
  <g fill={INK} stroke={INK} strokeWidth={2.2} strokeLinecap="round">
    <path d="M-62 -140v-20l12 -4v18" fill="none" /><ellipse cx={-65} cy={-139} rx={4.5} ry={3.5} /><ellipse cx={-53} cy={-145} rx={4.5} ry={3.5} />
  </g>
)

/**
 * A light stroke with a thin soft rim, standing in for `filter: drop-shadow`: a filter on something that moves is
 * recomputed on every frame, two plain strokes cost nothing extra.
 */
export function Streak({ d, color = '#fff', rim = INK, width = 4, className, opacity }: { d: string; color?: string; rim?: string; width?: number; className?: string; opacity?: number }) {
  return (
    <g className={className} opacity={opacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={rim} strokeWidth={width + 3} opacity={0.22} />
      <path d={d} stroke={rim} strokeWidth={width + 1.4} opacity={0.4} />
      <path d={d} stroke={color} strokeWidth={width} />
    </g>
  )
}

/** Effects of the object poses (shapes only, no text, because the character may be flipped). */
export const PROP_FX: Partial<Record<Act, ReactNode>> = {
  'drive': <Streak className="dm-fx" d="M-96 -60h-22M-100 -44h-30M-94 -30h-18" />,
  'ride': <g className="dm-fx"><Streak d="M-90 -60h-22M-96 -44h-28" /><circle cx={-84} cy={-36} r={6} fill="#d8d4cc" opacity={0.8} /><circle cx={-96} cy={-40} r={8} fill="#e6e2da" opacity={0.6} /></g>,
  'bat': <Streak className="dm-fx" d="M70 -150Q96 -96 64 -52M58 -146Q80 -100 54 -60" />,
  'sword': <Streak className="dm-fx" d="M34 -200Q96 -150 70 -66" color="#e8f4ff" rim="#7fb8ff" width={6} />,
  'umbrella': <path className="dm-fx" d="M-80 -150l-4 10M-60 -110l-4 10M-90 -70l-4 10M96 -140l-4 10M84 -96l-4 10M100 -56l-4 10" fill="none" stroke="#7fb8ff" strokeWidth={2.4} strokeLinecap="round" />,
  'guitar': <g className="dm-fx">{notes}</g>,
  'drink': <Streak className="dm-fx" d="M30 -100q-4 -6 0 -12q4 -6 0 -12M38 -98q-4 -6 0 -12q4 -6 0 -12" width={2.4} />
}
