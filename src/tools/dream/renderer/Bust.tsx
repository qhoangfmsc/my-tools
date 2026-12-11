/** The female chest and the necklines drawn around it. */
import { tint } from './ink'

/** Each breast is a circle (centre `x` from the middle, `y`, radius `r`); a fuller size is rounder and sits lower. */
export const bustShape = (size: number) => {
  const r = 3.5 + size * 2.7
  return { r, x: r * 0.8 + 1.5, y: -89 + size * 1.8 }
}
const polar = (s: number, x: number, y: number, r: number, degrees: number): string => {
  const a = (degrees * Math.PI) / 180
  return `${s * (x + r * Math.cos(a))} ${y + r * Math.sin(a)}`
}

/** Round breasts: a cast shade under each, a highlight on top and an outline from the outer side round to the inner bottom. */
export function Bust({ size, color, shape = bustShape(size) }: { size: number; color: string; shape?: ReturnType<typeof bustShape> }) {
  const { r, x, y } = shape
  return (
    <g>
      {[-1, 1].map((s) => {
        const sweep = s > 0 ? 1 : 0
        const lower = `M${polar(s, x, y, r, 0)}A${r} ${r} 0 0 ${sweep} ${polar(s, x, y, r, 125)}`
        return (
          <g key={s}>
            <path d={`${lower}Q${s * x} ${y + r * 1.45} ${polar(s, x, y, r, 0)}Z`} fill={tint(color, -0.4)} opacity={0.5} />
            <ellipse cx={s * (x + r * 0.12)} cy={y - r * 0.38} rx={r * 0.45} ry={r * 0.3} fill={tint(color, 0.4)} opacity={0.55} />
            <path d={`M${polar(s, x, y, r, -35)}A${r} ${r} 0 0 ${sweep} ${polar(s, x, y, r, 125)}`} fill="none" stroke={tint(color, -0.6)} strokeWidth={1.7} strokeLinecap="round" />
          </g>
        )
      })}
    </g>
  )
}

/** The deep round neckline of the scoop dress, with a short cleavage line that deepens with the bust. */
export function ScoopNeck({ skin, trim, bust }: { skin: string; trim: string; bust: number }) {
  const bottom = -88 + bust * 1.2
  const cleft = 2 + bust * 2
  return (
    <g>
      <path d={`M-12 -101.5Q-13 ${bottom} 0 ${bottom}Q13 ${bottom} 12 -101.5Q0 -98 -12 -101.5Z`} fill={skin} />
      <path d={`M-12 -101.5Q-13 ${bottom} 0 ${bottom}Q13 ${bottom} 12 -101.5`} fill="none" stroke={trim} strokeWidth={2.4} strokeLinecap="round" />
      {bust > 0 && <path d={`M-3 ${bottom - cleft}Q-0.5 ${bottom - cleft * 0.4} 0 ${bottom}M3 ${bottom - cleft}Q0.5 ${bottom - cleft * 0.4} 0 ${bottom}`} fill="none" stroke={tint(skin, -0.35)} strokeWidth={1.3} strokeLinecap="round" />}
    </g>
  )
}

/** One opaque lace scallop: a small light disc with a darker rim and a dot, sitting on the fabric. */
const scallop = (x: number, y: number, color: string, key: string | number) => (
  <g key={key}>
    <circle cx={x} cy={y} r={2.3} fill={tint(color, 0.55)} stroke={tint(color, -0.15)} strokeWidth={0.8} />
    <circle cx={x} cy={y} r={0.7} fill={tint(color, -0.1)} />
  </g>
)

/** A row of lace scallops along the curved hem of a long dress. */
export function LaceHem({ wide, hem, color }: { wide: number; hem: number; color: string }) {
  const count = Math.floor((wide * 2 - 4) / 4.4)
  return (
    <g>
      {Array.from({ length: count + 1 }, (_, i) => {
        const x = -wide + 2 + (i * (wide * 2 - 4)) / count
        return scallop(x, hem + 3.5 * (1 - (x / wide) ** 2) - 2.5, color, i)
      })}
    </g>
  )
}

/** V neckline of the slip nightgown, down to the bust line, with a lace band along it, thin straps and a short cleavage line. */
export const nightgownV = (y: number) => `M-11 -100Q-4 ${y - 4} 0 ${y}Q4 ${y - 4} 11 -100`

export function NightgownNeck({ shape, skin, trim, strap }: { shape: ReturnType<typeof bustShape>; skin: string; trim: string; strap: string }) {
  const { y } = shape
  // Points along each half of the V (a quadratic curve), pushed out onto the fabric side.
  const lace = [-1, 1].flatMap((s) => [0.08, 0.24, 0.4, 0.56, 0.72].map((t) => {
    const [ax, ay, cx, cy, bx, by] = [s * -11, -100, s * -4, y - 4, 0, y]
    const px = (1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx
    const py = (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * by
    const tx = 2 * (1 - t) * (cx - ax) + 2 * t * (bx - cx)
    const ty = 2 * (1 - t) * (cy - ay) + 2 * t * (by - cy)
    const length = Math.hypot(tx, ty) || 1
    const nx = (ty / length) * s
    const ny = (-tx / length) * s
    return scallop(px + nx * 2.2, py + ny * 2.2, strap, `${s}${t}`)
  }))
  const fold = tint(skin, -0.35)
  return (
    <g fill="none" strokeLinecap="round">
      {lace}
      <path d={`M-12 -99.8L-8 -103.5M12 -99.8L8 -103.5`} stroke={strap} strokeWidth={2.6} />
      <path d={`M-18 -96.4L${nightgownV(y).slice(1)}L18 -96.4`} stroke={trim} strokeWidth={2} strokeLinejoin="round" />
      <path d={`M-3 ${y - 6}Q-0.5 ${y - 2.5} 0 ${y}M3 ${y - 6}Q0.5 ${y - 2.5} 0 ${y}`} stroke={fold} strokeWidth={1.3} />
    </g>
  )
}

/** V neckline of the plunge top: from the shoulders down past the bust to the navel, with a trim, straps, the cleavage and underbust curves, and the navel. */
export const deepV = (tip = -60) => `M-11 -100Q-5 -78 0 ${tip}Q5 -78 11 -100`

export function DeepVNeck({ skin, trim, strap, bust, tip = -60, shape = bustShape(bust) }: { skin: string; trim: string; strap: string; bust: number; tip?: number; shape?: ReturnType<typeof bustShape> }) {
  const { r, x, y } = shape
  // The cleavage: two inner curves of the breasts meeting in a short line, longer and darker for a fuller bust.
  const top = y - r * 0.75
  const bottom = y + r * 0.45
  const fold = tint(skin, -0.3 - bust * 0.04)
  return (
    <g fill="none" strokeLinecap="round">
      {bust > 0 && (
        <>
          <path d={`M0 ${top}Q0 ${y} 0 ${bottom}`} stroke={tint(skin, -0.12)} strokeWidth={2 + bust} opacity={0.45} />
          {/* Underbust: the lower inner curve of each breast, where it shows inside the V. */}
          {[-1, 1].map((s) => <path key={s} d={`M${polar(s, x, y, r, 162)}A${r} ${r} 0 0 ${s > 0 ? 0 : 1} ${polar(s, x, y, r, 120)}`} stroke={fold} strokeWidth={1.2} />)}
          <path d={`M-2.6 ${top}Q-0.4 ${(top + bottom) / 2} 0 ${bottom}M2.6 ${top}Q0.4 ${(top + bottom) / 2} 0 ${bottom}`} stroke={fold} strokeWidth={1.3} />
        </>
      )}
      <path d="M-12 -99.8L-8 -103.5M12 -99.8L8 -103.5" stroke={strap} strokeWidth={3} />
      <path d={`M-18 -96.4L${deepV(tip).slice(1)}L18 -96.4`} stroke={trim} strokeWidth={2} strokeLinejoin="round" />
      {tip > -65 && <path d="M-0.8 -66.5Q0 -64.5 0.8 -66.5" stroke={tint(skin, -0.4)} strokeWidth={1.3} />}
    </g>
  )
}
