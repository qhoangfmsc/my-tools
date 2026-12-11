/**
 * Trousers, shorts, skirts and briefs. Trouser legs are widened from the build's own leg widths, so muscular thighs and
 * calves still show through, while a thin elderly leg swims in loose trousers. Hips sit at (±9, -60).
 */
import { along, between, buildOf, legWidths, limbPoints, tube, type P } from './body'
import { line, tint } from './ink'
import { isSet, wearsPants, type Dressed } from './outfit'

type Bottom = Dressed['bottom']

/** Trouser legs: base widths at the five leg points, the least room over the skin, and how far down the leg they reach (1 = ankle, below 1 = a share of the thigh). */
const PANTS: Partial<Record<Bottom, { base: number[]; gap: number; reach: number }>> = {
  jeans: { base: [17, 15.5, 13.5, 13, 12.5], gap: 3, reach: 1 },
  khaki: { base: [18, 17, 16, 15.5, 15], gap: 4, reach: 1 },
  trousers: { base: [17.5, 16.5, 15.5, 15, 14.5], gap: 4, reach: 1 },
  'wide-leg': { base: [19, 20.5, 22, 23.5, 25], gap: 5, reach: 1 },
  joggers: { base: [18, 17.5, 15.5, 13.5, 10.5], gap: 4, reach: 1 },
  leggings: { base: [0, 0, 0, 0, 0], gap: 1.4, reach: 1 },
  shorts: { base: [16, 15], gap: 4, reach: 0.45 },
  boxers: { base: [18, 17.5], gap: 6, reach: 0.85 },
  // Fitted through the thigh, flaring out from the knee.
  'flare-pants': { base: [16, 14.5, 12.5, 17, 24], gap: 2.5, reach: 1 }
}

/** The fabric over one leg, or null when the leg is bare (skirts, briefs, dresses). */
export function pantsOf(look: Dressed, hip: P, knee: P, ankle: P) {
  if (isSet(look.top) && !wearsPants(look)) return null
  const spec = PANTS[look.bottom]
  if (!spec) return null
  const skin = legWidths(look)
  const reach = look.bottom === 'shorts' && look.gender === 'female' ? 0.3 : spec.reach
  const points = reach < 1 ? [hip, between(hip, knee, reach)] : limbPoints(hip, knee, ankle)
  const widths = points.map((_, i) => Math.max(spec.base[i]!, skin[i]! + spec.gap))
  return { d: tube(points, widths), points, widths }
}

/** Hip half-width of the waist piece: wide enough to meet the legs of the build. */
function hips(look: Dressed) {
  const skin = legWidths(look)[0]!
  const spec = PANTS[look.bottom]
  return 9 + (spec ? Math.max(spec.base[0]!, skin + spec.gap) : skin + 2) / 2
}

/** Seams and folds down one trouser leg. */
export function PantsDetail({ look, side, hip, knee, ankle }: { look: Dressed; side: -1 | 1; hip: P; knee: P; ankle: P }) {
  const shade = tint(look.bottomColor, -0.45)
  const stroke = { fill: 'none', stroke: shade, strokeLinecap: 'round' } as const
  switch (look.bottom) {
    case 'jeans':
      return <path d={`M${between(hip, knee, 0.75)}q${side * 4} 3 ${side * 6} 0M${between(knee, ankle, 0.7)}q${side * -3} 3 ${side * -6} 1`} {...stroke} strokeWidth={1.4} />
    case 'trousers':
      return <path d={`M${between(hip, knee, 0.15)}L${knee}L${between(knee, ankle, 0.95)}`} {...stroke} strokeWidth={1.1} opacity={0.7} />
    case 'khaki':
      // A turned-up hem just above the ankle.
      return <path d={`M${along(knee, ankle, 0.84, -7.5)}L${along(knee, ankle, 0.84, 7.5)}`} {...stroke} strokeWidth={1.3} />
    case 'flare-pants':
    case 'wide-leg':
      return <path d={`M${between(hip, knee, 0.4)}Q${between(knee, ankle, 0.2)} ${between(knee, ankle, 0.95)}`} {...stroke} strokeWidth={1.2} opacity={0.7} />
    case 'joggers':
      return <path d={`M${between(knee, ankle, 0.5)}q${side * -3} 2 ${side * -5} 0`} {...stroke} strokeWidth={1.3} />
    case 'leggings':
      return <path d={`M${between(hip, knee, 0.3)}L${between(knee, ankle, 0.8)}`} fill="none" stroke={tint(look.bottomColor, 0.35)} strokeWidth={1.2} strokeLinecap="round" opacity={0.6} />
    case 'boxers':
    case 'shorts': {
      const end = between(hip, knee, look.bottom === 'boxers' ? 0.78 : look.gender === 'female' ? 0.22 : 0.37)
      return <path d={`M${end}l${side * 4} 0`} {...stroke} strokeWidth={1.4} />
    }
    default: return null
  }
}

/** The cuff band of joggers, drawn over the bottom of the trouser leg. */
export function Cuff({ look, knee, ankle }: { look: Dressed; knee: P; ankle: P }) {
  if (look.bottom !== 'joggers') return null
  const w = Math.max(10.5, legWidths(look)[4]! + 4)
  return <path d={tube([between(knee, ankle, 0.84), ankle], [w + 0.5, w])} fill={tint(look.bottomColor, -0.2)} {...line} strokeWidth={1.5} />
}

/** Everything round the hips: the top of the trousers, briefs or a skirt. */
export function Waist({ look }: { look: Dressed }) {
  const hw = hips(look)
  // Hips of curvier builds round out over the waistband.
  const flare = buildOf(look).hips * 0.5
  if (look.top === 'swimsuit') {
    // The high-cut legs of the one-piece swimsuit, joining the top drawn above.
    const color = look.topColor
    return (
      <g>
        <path d={`M${-hw + 1} -60Q${-hw + 4} -53 -4.5 -46.5Q0 -45 4.5 -46.5Q${hw - 4} -53 ${hw - 1} -60Z`} fill={color} />
        <path d={`M${-hw + 1} -60Q${-hw + 4} -53 -4.5 -46.5Q0 -45 4.5 -46.5Q${hw - 4} -53 ${hw - 1} -60`} fill="none" {...line} />
      </g>
    )
  }
  if (isSet(look.top)) return null
  if (look.top === 'cloak') return null
  const color = look.bottomColor
  const shade = tint(color, -0.4)
  switch (look.bottom) {
    case 'briefs':
      return (
        <g>
          <path d={`M${-hw} -62Q0 -59 ${hw} -62Q${hw - 2} -54 5 -46.5Q0 -45 -5 -46.5Q${-hw + 2} -54 ${-hw} -62Z`} fill={color} {...line} />
          <path d={`M${-hw + 0.5} -59.5Q0 -56.5 ${hw - 0.5} -59.5`} fill="none" stroke={shade} strokeWidth={1.4} />
        </g>
      )
    case 'string-bottom':
      // A small front triangle sitting low on the hips, tied with strings at each side.
      return (
        <g>
          <path d={`M${-hw + 1} -60Q0 -56.5 ${hw - 1} -60`} fill="none" stroke={color} strokeWidth={1.3} />
          <path d={`M-8 -58.2Q0 -56.6 8 -58.2Q5 -51 2.8 -47Q0 -46 -2.8 -47Q-5 -51 -8 -58.2Z`} fill={color} {...line} strokeWidth={1.5} />
          {[-1, 1].map((s) => <path key={s} d={`M${s * (hw - 1)} -60l${s * 2} 5M${s * (hw - 1)} -60l${s * -1} 5.5`} stroke={color} strokeWidth={1.3} strokeLinecap="round" />)}
        </g>
      )
    case 'pencil-skirt':
      return (
        <g>
          <path d={`M${-hw} -64Q0 -60 ${hw} -64Q${hw + 3 + flare} -50 ${hw - 1} -30Q0 -26.5 ${-hw + 1} -30Q${-hw - 3 - flare} -50 ${-hw} -64Z`} fill={color} {...line} />
          <path d={`M${-hw + 0.5} -60.5Q0 -57 ${hw - 0.5} -60.5M0 -35V-28.5`} fill="none" stroke={shade} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )
    case 'slit-skirt':
      // A wrap skirt cut away on the right, from the hip down, so one leg shows.
      return (
        <g>
          <path d={`M${-hw} -64Q0 -60 ${hw} -64Q${hw + 5 + flare} -52 ${hw + 3} -46L8 -42Q9 -24 11 -8Q-6 -3 ${-hw - 11} -8Q${-hw - 7 - flare} -34 ${-hw} -64Z`} fill={color} {...line} />
          <path d={`M${hw + 3} -46L8 -42Q9 -24 11 -8`} fill="none" stroke={tint(color, 0.45)} strokeWidth={1.4} strokeLinecap="round" />
          <path d={`M-4 -58Q-8 -34 -6 -7`} fill="none" stroke={shade} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
        </g>
      )
    case 'mini-skirt':
    case 'skirt':
    case 'long-skirt': {
      const [hem, flare] = look.bottom === 'mini-skirt' ? [-41, 8] : look.bottom === 'skirt' ? [-31, 13] : [-6, 15]
      const d = look.bottom === 'long-skirt'
        ? `M${-hw} -64Q0 -60 ${hw} -64Q${hw + 9} -32 ${hw + flare} ${hem}Q0 ${hem + 6} ${-hw - flare} ${hem}Q${-hw - 9} -32 ${-hw} -64Z`
        : `M${-hw} -64Q0 -60 ${hw} -64L${hw + flare} ${hem}Q0 ${hem + 7} ${-hw - flare} ${hem}Z`
      return (
        <g>
          <path d={d} fill={color} {...line} />
          <path d={`M-7 -60L-11 ${hem + 1}M0 -59V${hem + 4}M7 -60L11 ${hem + 1}`} fill="none" stroke={shade} strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
        </g>
      )
    }
    default: {
      // Trousers and shorts: the seat and crotch joining the two legs, a waistband and a fastening.
      const belt = look.bottom === 'trousers' || look.bottom === 'khaki'
      return (
        <g>
          <path d={`M${-hw} -62Q0 -58 ${hw} -62Q${hw + flare} -57 ${hw} -52Q8 -48 0 -54Q-8 -48 ${-hw} -52Q${-hw - flare} -57 ${-hw} -62Z`} fill={color} {...line} />
          {belt && <path d={`M${-hw} -61.5Q0 -57.5 ${hw} -61.5V-58Q0 -54 ${-hw} -58Z`} fill="#3a2a22" />}
          {belt && <rect x={-3} y={-60.5} width={6} height={4.5} rx={1} fill="none" stroke="#e0b44c" strokeWidth={1.3} />}
          {look.bottom === 'jeans' && <circle cx={0} cy={-58.5} r={1.2} fill="#e0b44c" />}
          {look.bottom === 'joggers' && <path d="M-1 -59l-2 6M1 -59l2 6" stroke={tint(color, 0.6)} strokeWidth={1.1} strokeLinecap="round" />}
          {look.bottom === 'leggings' && <path d={`M${-hw} -58Q0 -54 ${hw} -58`} fill="none" stroke={shade} strokeWidth={1.3} />}
        </g>
      )
    }
  }
}
