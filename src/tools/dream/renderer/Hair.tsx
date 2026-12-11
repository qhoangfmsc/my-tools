/**
 * Hair of the hand-built character, anime style, built from separate locks: they spring from a whorl on the crown and
 * fan out over a shell bigger than the skull, flicking out at the tips. Each lock carries a cel shadow, one strand line
 * and a piece of the shine ring; darker locks behind the head give the hair its thickness. Shapes: `maleHair`,
 * `femaleHair`, building blocks: `hairKit`.
 */
import { useId } from 'react'
import type { Look } from '../shared/types'
import { FEMALE } from './femaleHair'
import type { Lock, P, Style } from './hairKit'
import { HairOrnaments } from './HairOrnaments'
import { INK, tint } from './ink'
import { MALE } from './maleHair'

const STYLES: Record<Look['hair'], Style> = { ...MALE, ...FEMALE }

const fmt = (n: number) => Math.round(n * 10) / 10
const pt = ([x, y]: P) => `${fmt(x)} ${fmt(y)}`
const lerp = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]

/** The second piece of a cubic curve cut at `s`: [start, control, control, end]. */
function tail(p0: P, p1: P, p2: P, p3: P, s: number): [P, P, P, P] {
  const p12 = lerp(p1, p2, s)
  const p123 = lerp(p12, lerp(p2, p3, s), s)
  return [lerp(lerp(lerp(p0, p1, s), p12, s), p123, s), p123, lerp(p2, p3, s), p3]
}

function frame(l: Lock, part: P) {
  const toward = l.r ? undefined : Math.hypot(l.t[0] - part[0], l.t[1] - part[1]) || 1
  const r: P = l.r ?? [part[0] + ((l.t[0] - part[0]) / toward!) * 4, part[1] + ((l.t[1] - part[1]) / toward!) * 4]
  const d: P = [l.t[0] - r[0], l.t[1] - r[1]]
  const len = Math.hypot(d[0], d[1]) || 1
  const u: P = [d[0] / len, d[1] / len]
  // The side normal always points to the right of the picture, so `b` and `f` read the same on every lock.
  const n: P = -u[1] < 0 || (u[1] === 0 && u[0] > 0) ? [u[1], -u[0]] : [-u[1], u[0]]
  const at = (k: number, off: number): P => [r[0] + d[0] * k + n[0] * off, r[1] + d[1] * k + n[1] * off]
  const b = l.b ?? 0
  const f = l.f ?? 0
  const wave = l.wave ?? 0
  // Locks are fat petals: full width a third of the way down, then tapering to the tip. A wave pushes the two
  // control points opposite ways, turning the lock into an S.
  const h = l.w * 0.8
  const tip: P = [l.t[0] + n[0] * f, l.t[1] + n[1] * f]
  const left: [P, P, P, P] = [at(0, -h * 0.45), at(0.35, -h * 1.05 + b * 0.7 + wave), at(0.78, -h * 0.55 + b + f * 0.4 - wave), tip]
  const right: [P, P, P, P] = [at(0, h * 0.45), at(0.35, h * 1.05 + b * 0.7 + wave), at(0.78, h * 0.55 + b + f * 0.4 - wave), tip]
  return { r, d, u, n, len, at, b, f, h, wave, tip, left, right }
}

const cubic = ([a, b, c, d]: [P, P, P, P]) => `M${pt(a)}C${pt(b)} ${pt(c)} ${pt(d)}`

/** Fill, outline (starting a fifth of the way down, so roots melt into the crown), cel shadow, strand line and shine. */
function lockPaths(l: Lock, part: P, ringY: number) {
  const g = frame(l, part)
  const [a, a1, a2] = g.left
  const [b0, b1, b2] = g.right
  const fill = `M${pt(a)}C${pt(a1)} ${pt(a2)} ${pt(g.tip)}C${pt(b2)} ${pt(b1)} ${pt(b0)}Z`
  const outline = `${cubic(tail(...g.left, 0.22))}${cubic(tail(...g.right, 0.22))}`
  // Shadow: the right half of the lock from the middle down, the side away from the light.
  const [s0, s1, s2] = tail(...g.right, 0.45)
  const mid = g.at(0.45, g.b * 0.75)
  const shadow = `M${pt(mid)}L${pt(s0)}C${pt(s1)} ${pt(s2)} ${pt(g.tip)}Q${pt(g.at(0.75, g.b * 0.9 + g.f * 0.3 - g.wave * 0.6))} ${pt(mid)}Z`
  const strand = g.len > 28
    ? `M${pt(g.at(0.38, -g.h * 0.28 + g.b * 0.5 + g.wave * 0.6))}Q${pt(g.at(0.7, -g.h * 0.18 + g.b + g.f * 0.3 - g.wave * 0.8))} ${pt(g.at(0.9, g.b * 0.5 + g.f * 0.7 - g.h * 0.05))}`
    : ''
  // Shine: a small lens where the lock crosses the shine ring, on its lit side.
  let shine = ''
  const k = Math.abs(g.d[1]) > 1 ? (ringY - g.r[1]) / g.d[1] : -1
  if (k > 0.1 && k < 0.8) {
    const c = g.at(k, -g.h * 0.2 + g.b * Math.min(1, k * 1.3))
    const half = Math.min(7, g.len * 0.13)
    const ends: [P, P] = [[c[0] - g.u[0] * half, c[1] - g.u[1] * half], [c[0] + g.u[0] * half, c[1] + g.u[1] * half]]
    const ww = l.w * 0.17
    shine = `M${pt(ends[0])}Q${pt([c[0] + g.n[0] * ww, c[1] + g.n[1] * ww])} ${pt(ends[1])}Q${pt([c[0] - g.n[0] * ww, c[1] - g.n[1] * ww])} ${pt(ends[0])}Z`
  }
  return { fill, outline, shadow, strand, shine }
}

function capPaths({ top, side, low }: Style['cap'], arch?: number) {
  const outer = `M${-side} ${low}C${-side - 6} ${low - 60} ${fmt(-side * 0.74)} ${top} 0 ${top}C${fmt(side * 0.74)} ${top} ${side + 6} ${low - 60} ${side} ${low}`
  // Without a drawn hairline the shell stops above the brows, hidden under the fringe.
  const up = arch ?? low + 170
  const hairline = `M${side} ${low}C${side - 2} ${fmt(low - up * 0.8)} ${fmt(side * 0.55)} ${low - up} 0 ${low - up}C${fmt(-side * 0.55)} ${low - up} ${-side + 2} ${fmt(low - up * 0.8)} ${-side} ${low}`
  return { fill: `${outer}${hairline.replace(/^M[^C]+/, '')}Z`, outer, hairline }
}

/** No shadow of bangs on the forehead for styles that leave it free. */
export const bareFront = (hair: Look['hair']) => STYLES[hair].arch !== undefined || hair === 'crew-cut' || hair === 'spiky'

const ink = { fill: 'none', stroke: INK, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** Base, shadow and highlight of a hair colour. Very dark hair is lifted a little so its layers still read apart. */
function tones(color: string) {
  const light = [1, 3, 5].reduce((sum, i) => sum + parseInt(color.slice(i, i + 2), 16), 0) / 3
  const lift = light < 80 ? 0.2 : 0
  return { base: tint(color, lift), shade: tint(color, lift - 0.2), light: tint(color, lift + 0.5), deep: tint(color, lift - 0.38) }
}

function Locks({ locks, part, ringY, color, front }: { locks: Lock[]; part: P; ringY: number; color: string; front: boolean }) {
  const tone = tones(color)
  const fill = front ? tone.base : tone.shade
  const shadow = front ? tone.shade : tone.deep
  return locks.map((l, i) => {
    const p = lockPaths(l, part, ringY)
    return (
      <g key={i}>
        <path d={p.fill} fill={fill} />
        <path d={p.shadow} fill={shadow} />
        {front && p.strand && <path d={p.strand} {...ink} stroke={tone.deep} strokeWidth={1} />}
        {front && p.shine && <path d={p.shine} fill={tone.light} />}
        <path d={p.outline} {...ink} strokeWidth={1.6} />
      </g>
    )
  })
}

/** Locks behind the head (and behind the body, for long hair), darker, for volume around the silhouette. */
export function HairBehind({ look }: { look: Look }) {
  const style = STYLES[look.hair]
  return style.back ? <Locks locks={style.back} part={style.part} ringY={0} color={look.hairColor} front={false} /> : null
}

export function Hair({ look }: { look: Look }) {
  const style = STYLES[look.hair]
  const color = look.hairColor
  const cap = capPaths(style.cap, style.arch)
  const tone = tones(color)
  const id = `hair${useId().replace(/\W/g, '')}`
  const bare = style.arch !== undefined
  const ringY = style.cap.top + 26
  return (
    <g>
      {style.ornaments && <HairOrnaments ornaments={style.ornaments} tone={tone} layer="under" />}
      {/* The shell: hair colour on the crown, darkening into the gaps between the fringe locks. */}
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={-184} x2={0} y2={-160}>
        <stop offset={0} stopColor={tone.base} />
        <stop offset={1} stopColor={bare ? tone.base : tone.deep} />
      </linearGradient>
      <path d={cap.fill} fill={`url(#${id})`} />
      {/* Combed-back locks run on over the crown: they are cut to the shell so no tips stick out. */}
      {bare && <clipPath id={`${id}c`}><path d={cap.fill} /></clipPath>}
      {!bare && <path d={cap.outer} {...ink} strokeWidth={2.2} />}
      <g clipPath={bare ? `url(#${id}c)` : undefined}>
        <Locks locks={style.locks} part={style.part} ringY={ringY} color={color} front />
      </g>
      {bare && <path d={`${cap.outer}${cap.hairline.replace(/^M[^C]+/, '')}`} {...ink} strokeWidth={2.2} />}
      {style.over && <Locks locks={style.over} part={style.part} ringY={ringY} color={color} front />}
      {style.ornaments && <HairOrnaments ornaments={style.ornaments} tone={tone} layer="over" />}
    </g>
  )
}
