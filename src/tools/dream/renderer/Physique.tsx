/**
 * What shows on a bare torso: collarbones, chest, ribs or abs depending on the build, the navel, chest tattoos, and the
 * bra and bikini tops worn over a bare chest. Torso coordinates: neck -103, shoulders -94, waist -78, waistband -60.
 */
import type { Look } from '../shared/types'
import type { bustShape } from './Bust'
import { TATTOO, tint } from './ink'

type Shape = ReturnType<typeof bustShape>

const MALE: Record<Look['build'], string> = {
  muscular: 'M-18 -90Q-10 -80 -1 -85M18 -90Q10 -80 1 -85M0 -79V-60M-9 -76q4.5 1.6 8 0M1 -76q3.5 1.6 8 0M-9 -70q4.5 1.6 8 0M1 -70q3.5 1.6 8 0M-8 -64q4 1.4 7 0M1 -64q3 1.4 7 0'
    + 'M-17 -71Q-13 -61 -5 -57M17 -71Q13 -61 5 -57M-18 -83l3 1.6M-18 -79l3 1.6M18 -83l-3 1.6M18 -79l-3 1.6',
  medium: 'M-16 -88Q-9 -83 -2 -86M16 -88Q9 -83 2 -86',
  slim: 'M-15 -88Q-9 -85 -3 -87M15 -88Q9 -85 3 -87M-13 -81q3 1.2 6 0M-13.5 -77q3 1.2 6 0M13 -81q-3 1.2 -6 0M13.5 -77q-3 1.2 -6 0',
  stocky: 'M-16 -84Q-9 -79 -2 -83M16 -84Q9 -79 2 -83M-12 -66Q0 -61 12 -66',
  elderly: 'M-15 -83Q-9 -77 -3 -81M15 -83Q9 -77 3 -81M-12 -76q3 1.2 6 0M-12.5 -72q3 1.2 6 0M12 -76q-3 1.2 -6 0M12.5 -72q-3 1.2 -6 0',
  // Eight-pack: broad pecs, four rows of abs, deep obliques and the serratus along the ribs.
  athletic: 'M-20 -91Q-10 -78 -1 -84M20 -91Q10 -78 1 -84M0 -80V-58M-9 -77q4.5 1.6 8 0M1 -77q3.5 1.6 8 0M-9 -72q4.5 1.6 8 0M1 -72q3.5 1.6 8 0M-8.5 -67q4 1.5 7.5 0M1 -67q3.5 1.5 7.5 0'
    + 'M-7.5 -62q3.5 1.3 6.5 0M1 -62q3 1.3 6.5 0M-18 -72Q-13 -61 -5 -56.5M18 -72Q13 -61 5 -56.5M-20 -84l3.5 1.8M-20 -80l3.5 1.8M-19 -76l3 1.6M20 -84l-3.5 1.8M20 -80l-3.5 1.8M19 -76l-3 1.6',
  // A faint six-pack on a slim frame.
  lean: 'M-15 -89Q-9 -83 -1 -86M15 -89Q9 -83 1 -86M0 -80V-62M-7 -76q3.5 1.4 6.5 0M0.5 -76q3 1.4 6.5 0M-7 -70.5q3.5 1.4 6.5 0M0.5 -70.5q3 1.4 6.5 0M-6.5 -65q3 1.2 6 0M0.5 -65q3 1.2 6 0M-14 -68Q-10 -60 -5 -57.5M14 -68Q10 -60 5 -57.5',
  curvy: '',
  model: ''
}
const NIPPLE_Y: Record<Look['build'], number> = { muscular: -87, medium: -87.5, slim: -88, stocky: -86, elderly: -83.5, athletic: -87, lean: -88, curvy: -88, model: -88 }

/** Anatomy lines of a bare torso. `female` is only drawn under a bra, bikini or sports top. */
export function BareChest({ look }: { look: Look }) {
  const stroke = { fill: 'none', stroke: tint(look.skin, -0.3), strokeLinecap: 'round', strokeWidth: 1.2 } as const
  const collar = look.build === 'elderly' ? 1.5 : 1.1
  if (look.gender === 'female') {
    return (
      <g>
        <path d="M-12 -98q5.5 1.8 9.5 0.5M12 -98q-5.5 1.8 -9.5 0.5" {...stroke} strokeWidth={1} />
        {(look.build === 'muscular' || look.build === 'model') && <path d="M0 -76V-63M-7 -72q3 1 6 0M1 -72q3 1 6 0M-6.5 -66.5q3 1 5.5 0M1 -66.5q3 1 5.5 0" {...stroke} opacity={0.7} />}
        <path d="M-0.9 -62.5q0.9 2 1.8 0" {...stroke} />
      </g>
    )
  }
  const y = NIPPLE_Y[look.build] ?? -87.5
  return (
    <g>
      <path d="M-13 -97.5q6 2 10.5 0.5M13 -97.5q-6 2 -10.5 0.5" {...stroke} strokeWidth={collar} />
      <path d={MALE[look.build] || MALE.medium} {...stroke} opacity={look.build === 'lean' ? 0.6 : 1} />
      {[-1, 1].map((s) => <circle key={s} cx={s * 9.5} cy={y} r={1.1} fill={tint(look.skin, -0.28)} />)}
      <path d="M-0.9 -62.5q0.9 2 1.8 0" {...stroke} />
    </g>
  )
}

/** Tribal wings over the chest, a dagger down the breastbone and script down the ribs. */
export function ChestTattoo() {
  const wing = 'M-2 -93Q-9 -99 -19 -96Q-14 -94.5 -12.5 -91.5Q-17 -91 -20 -87Q-13 -88.5 -8 -86.5Q-5 -89.5 -2 -93Z'
  return (
    <g fill={TATTOO} opacity={0.78}>
      <path d={wing} />
      <path d={wing} transform="scale(-1 1)" />
      <path d="M0 -95l2 3l-2 14l-2 -14ZM-4 -91h8" stroke={TATTOO} strokeWidth={1.2} strokeLinecap="round" />
      <path d="M-15 -79q-4 5 -2 11q2 -4 4 -6q-1 5 1 9q2 -5 5 -7" fill="none" stroke={TATTOO} strokeWidth={1.3} strokeLinecap="round" />
    </g>
  )
}

const polar = (s: number, { x, y, r }: Shape, degrees: number): string => {
  const a = (degrees * Math.PI) / 180
  return `${s * (x + r * Math.cos(a))} ${y + r * Math.sin(a)}`
}

/** The short line where the two breasts meet, above a bra or bikini. */
function Cleavage({ shape, skin }: { shape: Shape; skin: string }) {
  const top = shape.y - shape.r * 0.6
  const bottom = shape.y + shape.r * 0.35
  return <path d={`M-2.4 ${top}Q-0.4 ${(top + bottom) / 2} 0 ${bottom}M2.4 ${top}Q0.4 ${(top + bottom) / 2} 0 ${bottom}`} fill="none" stroke={tint(skin, -0.35)} strokeWidth={1.3} strokeLinecap="round" />
}

/** A bra: cups over the lower part of each breast, an underband and thin straps. */
export function Bra({ shape, color, skin }: { shape: Shape; color: string; skin: string }) {
  const { r, x, y } = shape
  const trim = tint(color, -0.35)
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Cleavage shape={shape} skin={skin} />
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${polar(s, shape, -18)}L${s * 11} -101.5`} stroke={color} strokeWidth={1.8} />
          <path d={`M${polar(s, shape, -18)}A${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${polar(s, shape, 188)}Q${s * x} ${y - r * 0.05} ${polar(s, shape, -18)}Z`} fill={color} stroke={trim} strokeWidth={1.4} />
          <path d={`M${polar(s, shape, 182)}Q${s * x} ${y + r * 0.12} ${polar(s, shape, -12)}`} fill="none" stroke={tint(color, 0.5)} strokeWidth={1} strokeDasharray="0.1 2" />
        </g>
      ))}
      <path d={`M${-x - r * 0.95} ${y + r * 0.82}Q0 ${y + r * 1.12} ${x + r * 0.95} ${y + r * 0.82}`} fill="none" stroke={color} strokeWidth={3} />
    </g>
  )
}

/** A string bikini top: two triangles, ties round the neck and the back. */
export function Bikini({ shape, color, skin }: { shape: Shape; color: string; skin: string }) {
  const { r, x, y } = shape
  const trim = tint(color, -0.35)
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Cleavage shape={shape} skin={skin} />
      {[-1, 1].map((s) => {
        const apex: [number, number] = [s * (x - r * 0.1), y - r * 1.02]
        const inner: [number, number] = [s * Math.max(1.4, x - r * 0.92), y + r * 0.78]
        const outer: [number, number] = [s * (x + r * 0.98), y + r * 0.5]
        return (
          <g key={s}>
            <path d={`M${apex}L${s * 7.5} -103`} stroke={color} strokeWidth={1.4} fill="none" />
            <path d={`M${outer}L${s * (x + r * 1.05)} ${y + r * 0.48}`} stroke={color} strokeWidth={1.4} fill="none" />
            <path d={`M${apex}Q${s * (x + r * 0.85)} ${y - r * 0.3} ${outer}Q${s * x} ${y + r * 1.15} ${inner}Q${s * (x - r * 0.75)} ${y - r * 0.2} ${apex}Z`} fill={color} stroke={trim} strokeWidth={1.4} />
          </g>
        )
      })}
    </g>
  )
}
