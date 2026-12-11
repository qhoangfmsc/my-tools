/** Buns, bows, hairpins and braids for the layered hairstyles, shaded the same way as the locks. */
import type { Ornament, P } from './hairKit'
import { INK, tint } from './ink'

const ink = { stroke: INK, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const GOLD = '#e0b44c'

interface Tones { base: string; shade: string; light: string; deep: string }

function Bun({ at: [x, y], r, tone }: { at: P; r: number; tone: Tones }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={tone.base} />
      <path d={`M${x + r * 0.2} ${y - r}A${r} ${r} 0 0 1 ${x + r * 0.2} ${y + r}Q${x + r * 0.5} ${y} ${x + r * 0.2} ${y - r}Z`} fill={tone.shade} />
      {/* The coil: two strand arcs and a shine. */}
      <path d={`M${x - r * 0.7} ${y + r * 0.1}Q${x - r * 0.2} ${y - r * 0.8} ${x + r * 0.6} ${y - r * 0.35}M${x - r * 0.5} ${y + r * 0.55}Q${x + r * 0.1} ${y - r * 0.1} ${x + r * 0.75} ${y + r * 0.2}`} fill="none" stroke={tone.deep} strokeWidth={1} strokeLinecap="round" />
      <ellipse cx={x - r * 0.35} cy={y - r * 0.45} rx={r * 0.28} ry={r * 0.14} transform={`rotate(-30 ${x - r * 0.35} ${y - r * 0.45})`} fill={tone.light} />
      <circle cx={x} cy={y} r={r} fill="none" {...ink} strokeWidth={1.8} />
    </g>
  )
}

function Ribbon({ at: [x, y], size: s, color = '#e8758f', tails, angle = 0 }: { at: P; size: number; color?: string; tails?: number; angle?: number }) {
  const dark = tint(color, -0.25)
  return (
    <g transform={`rotate(${angle} ${x} ${y})`}>
      {tails && <path d={`M${x - 2} ${y + 2}Q${x - s * 0.6} ${y + tails * 0.5} ${x - s * 0.4} ${y + tails}l${s * 0.35} -3ZM${x + 2} ${y + 2}Q${x + s * 0.7} ${y + tails * 0.5} ${x + s * 0.6} ${y + tails}l-${s * 0.35} -2Z`} fill={dark} {...ink} strokeWidth={1.3} />}
      <path d={`M${x} ${y}Q${x - s * 0.5} ${y - s * 0.9} ${x - s * 1.2} ${y - s * 0.5}Q${x - s * 1.3} ${y + s * 0.4} ${x} ${y}ZM${x} ${y}Q${x + s * 0.5} ${y - s * 0.9} ${x + s * 1.2} ${y - s * 0.5}Q${x + s * 1.3} ${y + s * 0.4} ${x} ${y}Z`} fill={color} {...ink} strokeWidth={1.4} />
      <path d={`M${x - s * 0.3} ${y - s * 0.15}L${x - s * 0.85} ${y - s * 0.3}M${x + s * 0.3} ${y - s * 0.15}L${x + s * 0.85} ${y - s * 0.3}`} stroke={dark} strokeWidth={1} />
      <ellipse cx={x} cy={y} rx={s * 0.28} ry={s * 0.32} fill={dark} {...ink} strokeWidth={1.3} />
    </g>
  )
}

/** A historical hairpin: a gold stick through the hair, a flower at its head and a dangling tassel. */
function Pin({ at: [x, y], angle, color = '#e8758f' }: { at: P; angle: number; color?: string }) {
  const petals = [0, 72, 144, 216, 288]
  return (
    <g transform={`rotate(${angle} ${x} ${y})`}>
      <path d={`M${x} ${y}V${y + 24}`} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
      <path d={`M${x} ${y}V${y + 24}`} stroke={GOLD} strokeWidth={1.8} strokeLinecap="round" />
      <g transform={`rotate(${-angle} ${x} ${y})`}>
        <path d={`M${x + 4} ${y + 2}V${y + 16}`} stroke={GOLD} strokeWidth={1} />
        <circle cx={x + 4} cy={y + 18} r={2} fill={color} {...ink} strokeWidth={1} />
        <path d={`M${x + 3} ${y + 20}l-1 6M${x + 5} ${y + 20}l1 6`} stroke={color} strokeWidth={1.2} strokeLinecap="round" />
      </g>
      {petals.map((a) => <ellipse key={a} cx={x} cy={y - 4} rx={2.6} ry={4} transform={`rotate(${a} ${x} ${y})`} fill={color} {...ink} strokeWidth={1} />)}
      <circle cx={x} cy={y} r={2} fill={GOLD} {...ink} strokeWidth={0.8} />
    </g>
  )
}

function Braid({ from, to, w, tone }: { from: P; to: P; w: number; tone: Tones }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1])
  const count = Math.max(3, Math.round(len / (w * 0.62)))
  const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI - 90
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const k = (i + 0.5) / count
        const cx = from[0] + (to[0] - from[0]) * k
        const cy = from[1] + (to[1] - from[1]) * k
        const side = i % 2 ? 1 : -1
        const rx = (w / 2) * (1 - k * 0.3)
        return (
          <g key={i} transform={`rotate(${angle + side * 28} ${cx} ${cy})`}>
            <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.78} fill={i % 2 ? tone.shade : tone.base} {...ink} strokeWidth={1.5} />
            <path d={`M${cx - rx * 0.5} ${cy - rx * 0.25}Q${cx} ${cy - rx * 0.6} ${cx + rx * 0.5} ${cy - rx * 0.25}`} fill="none" stroke={tone.light} strokeWidth={1.4} strokeLinecap="round" />
          </g>
        )
      })}
    </g>
  )
}

/** Buns sit behind the shell, so draw them first; everything else goes on top of the locks. */
export function HairOrnaments({ ornaments, tone, layer }: { ornaments: Ornament[]; tone: Tones; layer: 'under' | 'over' }) {
  return ornaments.map((o, i) => {
    if (o.kind === 'bun') return layer === 'under' ? <Bun key={i} at={o.at} r={o.r} tone={tone} /> : null
    if (layer === 'under') return null
    if (o.kind === 'ribbon') return <Ribbon key={i} {...o} />
    if (o.kind === 'pin') return <Pin key={i} {...o} />
    return <Braid key={i} from={o.from} to={o.to} w={o.w} tone={tone} />
  })
}
