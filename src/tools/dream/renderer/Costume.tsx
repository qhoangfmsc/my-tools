/**
 * Costume sets: assassin, samurai, kimono, Renaissance, knight, Chinese imperial robe and the royal ball gown.
 * Torso coordinates as in `Torso`: neck -103, shoulders y -94, waist y about -78, hips -60, feet 0.
 */
import { deepV, type bustShape } from './Bust'
import { INK, line, tint } from './ink'
import type { Dressed } from './outfit'

type Shape = ReturnType<typeof bustShape>
const COSTUMES = ['assassin', 'samurai', 'kimono', 'renaissance', 'knight', 'imperial', 'royal-gown'] as const
type Costume = (typeof COSTUMES)[number]
export const isCostume = (top: string): top is Costume => (COSTUMES as readonly string[]).includes(top)

const GOLD = '#e0b44c'
const LEATHER = '#5a3a28'
export const STEEL = '#b9c2cc'
/** Depth of the royal gown's plunge: almost to the waist, past the navel. */
const ROYAL_V = -61

/** Hem height, half width at the hem and, for armour, the colour of the body piece. */
export function costumeFit(top: Costume, female: boolean): { hem: number; wide: number; fill?: string } {
  switch (top) {
    case 'assassin': return { hem: -50, wide: female ? 17 : 20 }
    case 'samurai': return { hem: -54, wide: 20 }
    case 'kimono': return { hem: -3, wide: 19 }
    case 'renaissance': return female ? { hem: -2, wide: 38 } : { hem: -50, wide: 23 }
    case 'knight': return { hem: -46, wide: female ? 19 : 22, fill: STEEL }
    case 'imperial': return { hem: -3, wide: female ? 30 : 28 }
    case 'royal-gown': return { hem: -1, wide: 42 }
  }
}

/** The royal gown's cloth: everything below the shoulders except the plunging V. */
export const royalCut = () => `M-60 -96L${deepV(ROYAL_V).slice(1)}L60 -96V20H-60Z`
export const ROYAL_TIP = ROYAL_V

/** A push-up corset lifts the bust and rounds it out. */
export const lifted = (shape: Shape): Shape => ({ r: shape.r * 1.08, x: shape.x + 0.3, y: shape.y - 3 })

/** Drawn under the body: the royal gown's train spreading on the floor to both sides. */
export function CostumeBack({ top, color, wide, hem }: { top: Costume; color: string; wide: number; hem: number }) {
  if (top !== 'royal-gown') return null
  return (
    <g>
      <path d={`M${-wide + 8} ${hem - 40}Q${-wide - 14} ${hem - 8} ${-wide - 36} ${hem + 6}Q0 ${hem + 16} ${wide + 36} ${hem + 6}Q${wide + 14} ${hem - 8} ${wide - 8} ${hem - 40}Z`} fill={tint(color, -0.22)} {...line} />
      <path d={`M${-wide - 30} ${hem + 7}Q0 ${hem + 15} ${wide + 30} ${hem + 7}`} fill="none" stroke={GOLD} strokeWidth={1.6} strokeDasharray="0.1 3" strokeLinecap="round" />
    </g>
  )
}

/** A small five-petal flower. */
const flower = (x: number, y: number, r: number) => [0, 72, 144, 216, 288].map((a) => {
  const t = (a * Math.PI) / 180
  return `M${x} ${y}m${(r * Math.sin(t)).toFixed(2)} ${(-r * Math.cos(t)).toFixed(2)}a${r * 0.55} ${r * 0.55} 0 1 1 0.01 0`
}).join('')

/** Crossed collar of the Japanese and Chinese robes: left over right, an under-collar showing at the neck. */
function WrapCollar({ band, under, width = 4 }: { band: string; under: string; width?: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d="M-7 -103L1 -88" stroke={under} strokeWidth={width} />
      <path d="M7 -103L-4 -78" stroke={band} strokeWidth={width + 1} />
      <path d="M8.6 -102L-2.3 -77M5.4 -103.5L-5.6 -79" stroke={INK} strokeWidth={1} />
    </g>
  )
}

/** A broad sash round the waist. */
const sash = (waist: number, top: number, bottom: number) => `M${-waist - 1.5} ${top}H${waist + 1.5}L${waist + 2} ${bottom}H${-waist - 2}Z`

/** A strap or edge drawn with an ink rim. */
const strap = (d: string, color: string, width: number) => (
  <g fill="none" strokeLinecap="round"><path d={d} stroke={INK} strokeWidth={width + 1.6} /><path d={d} stroke={color} strokeWidth={width} /></g>
)

/** Details drawn over each costume's body. */
export function CostumeTrim({ look, shape, bust, waist, wide, hem, shoulder }: { look: Dressed; shape: Shape; bust: number; waist: number; wide: number; hem: number; shoulder: number }) {
  const top = look.top as Costume
  const color = look.topColor
  const dark = tint(color, -0.45)
  const light = tint(color, 0.5)
  const female = look.gender === 'female'
  switch (top) {
    case 'assassin':
      return (
        <g>
          {/* A wrapped cowl up to the chin, crossed leather straps with a buckle, a red sash and a dagger at the hip. */}
          <path d="M-11 -113Q0 -107 11 -113L12.5 -100Q0 -94 -12.5 -100Z" fill={tint(color, -0.25)} {...line} strokeWidth={1.6} />
          <path d="M-9 -106Q0 -102 9 -106" fill="none" stroke={dark} strokeWidth={1.1} />
          <path d={`M7 -99L-7 ${hem + 4}`} fill="none" stroke={dark} strokeWidth={1.4} />
          {strap(`M${-shoulder + 3} -93L${waist - 1} -62M${shoulder - 3} -93L${-waist + 1} -62`, LEATHER, 3)}
          <rect x={-3} y={-81} width={6} height={5} rx={1} fill={STEEL} {...line} strokeWidth={1.2} />
          <path d={sash(waist, -62, -55)} fill="#9e2b35" {...line} strokeWidth={1.5} />
          <path d={`M${-waist + 2} -56l-3 12l4 -2l2 3l1 -12`} fill="#9e2b35" {...line} strokeWidth={1.3} />
          {strap(`M${waist + 1} -66L${waist + 5} -46`, '#2a2630', 2.4)}
          <path d={`M${waist - 2} -66.5h6`} stroke={STEEL} strokeWidth={2} strokeLinecap="round" />
          {[-90, -84].map((y) => <path key={y} d={`M${-wide + 3} ${y + 30}q3 -1 6 0`} fill="none" stroke={dark} strokeWidth={1} />)}
        </g>
      )
    case 'samurai':
      return (
        <g>
          <WrapCollar band={dark} under="#f4f1ec" />
          {/* Family crest on each side of the chest. */}
          {[-1, 1].map((s) => <g key={s}><circle cx={s * 11} cy={-86} r={3.2} fill="none" stroke={light} strokeWidth={1.1} /><path d={flower(s * 11, -86, 1.3)} fill={light} /></g>)}
          <path d={sash(waist, -63, -56)} fill={tint(look.bottomColor, -0.25)} {...line} strokeWidth={1.5} />
          <path d={`M${-waist} -59.5H${waist}`} stroke={tint(look.bottomColor, 0.3)} strokeWidth={1} />
          {/* The katana thrust through the sash: lacquered sheath, guard and wrapped hilt. */}
          {strap(`M${waist - 2} -61L${-waist - 22} -38`, '#2a1c2e', 3.6)}
          {strap(`M${waist - 2} -61L${waist + 11} -70`, '#f4f1ec', 3.2)}
          <path d={`M${waist + 1} -67L${waist + 9} -72.5`} stroke="#2a1c2e" strokeWidth={3.2} strokeDasharray="1.4 1.4" />
          <ellipse cx={waist - 1.5} cy={-61.5} rx={2.2} ry={3.4} transform={`rotate(-35 ${waist - 1.5} -61.5)`} fill={GOLD} {...line} strokeWidth={1} />
        </g>
      )
    case 'kimono': {
      const obi = '#f2c14e'
      return (
        <g>
          <WrapCollar band={dark} under="#fdfbf4" />
          <path d={`M${waist * 0.4} -66Q${wide * 0.42} -34 ${wide * 0.48} ${hem + 2}`} fill="none" stroke={dark} strokeWidth={1.3} />
          <path d={`${flower(-9, -48, 2.2)}${flower(8, -30, 2.6)}${flower(-12, -18, 2)}${flower(13, -12, 1.8)}${flower(-4, -86, 1.8)}${flower(10, -92, 1.5)}`} fill={light} opacity={0.85} />
          {/* The obi with its cord, and the bow peeking out at the back. */}
          <path d={`M${waist + 0.5} -82q9 -4 10 3q-1 6 -10 4ZM${waist + 0.5} -72q8 0 8 7q-5 2 -8 -2Z`} fill={obi} {...line} strokeWidth={1.4} />
          <path d={sash(waist, -82, -66)} fill={obi} {...line} strokeWidth={1.5} />
          <path d={`M${-waist - 1.5} -74H${waist + 1.5}`} stroke="#c8384a" strokeWidth={1.8} />
          <circle cx={0} cy={-74} r={1.7} fill="#c8384a" {...line} strokeWidth={1} />
          <path d={`M${-wide + 1} ${hem - 4}Q0 ${hem + 1} ${wide - 1} ${hem - 4}`} fill="none" stroke={dark} strokeWidth={1.4} />
        </g>
      )
    }
    case 'renaissance':
      return female ? <RenaissanceGown look={look} shape={shape} bust={bust} wide={wide} hem={hem} /> : (
        <g>
          {/* Doublet: slashed puffs showing gold, buttons, a pointed waist, and a ruff round the neck. */}
          <path d={[-12, -7, 7, 12].map((x) => `M${x} -94v12`).join('')} stroke={INK} strokeWidth={3.8} strokeLinecap="round" />
          <path d={[-12, -7, 7, 12].map((x) => `M${x} -94v12`).join('')} stroke={GOLD} strokeWidth={2} strokeLinecap="round" />
          {[-96, -88, -80, -72].map((y) => <circle key={y} cx={0} cy={y} r={1.4} fill={GOLD} stroke={INK} strokeWidth={0.8} />)}
          <path d={`M${-waist - 1} -67L0 -60L${waist + 1} -67`} fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinejoin="round" />
          <path d={`M${-wide + 4} ${hem - 5}L-4 -58M${wide - 4} ${hem - 5}L4 -58`} fill="none" stroke={dark} strokeWidth={1.2} />
          <Ruff />
        </g>
      )
    case 'knight':
      return (
        <g>
          {/* Breastplate ridge and plates, a tabard with a cross, a sword belt, mail below and a gorget at the neck. */}
          <path d={`M0 -100V-88M${-waist - 2} -70Q0 -64 ${waist + 2} -70`} fill="none" stroke={tint(STEEL, -0.35)} strokeWidth={1.4} />
          <path d="M-14 -94Q-17 -84 -12 -76" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.6} />
          <path d={`M-9 -90H9L11 ${hem + 3}H-11Z`} fill={color} {...line} strokeWidth={1.5} />
          <path d="M-1.6 -86h3.2v6h5v3.2h-5v10h-3.2v-10h-5v-3.2h5Z" fill={light} stroke={dark} strokeWidth={0.8} />
          <path d={sash(waist, -64, -59)} fill={LEATHER} {...line} strokeWidth={1.3} />
          <rect x={-3} y={-64.5} width={6} height={6} rx={1} fill={GOLD} {...line} strokeWidth={1} />
          <path d={Array.from({ length: Math.floor((wide * 2) / 3.2) }, (_, i) => `M${-wide + 1.5 + i * 3.2} ${hem - 2}a1.6 1.6 0 0 0 3.2 0`).join('')} fill="none" stroke={tint(STEEL, -0.3)} strokeWidth={0.9} />
          <path d="M-10 -104Q0 -99 10 -104L11 -99Q0 -94 -11 -99Z" fill={tint(STEEL, -0.12)} {...line} strokeWidth={1.4} />
        </g>
      )
    case 'imperial': {
      const belt = female ? -76 : -70
      return (
        <g>
          {/* Clouds, the waves along the hem, a wide border on the crossed collar, a jade belt and, for men, a dragon roundel. */}
          <path d={[[-14, -30], [12, -40], [-8, -52], [14, -20]].map(([x, y]) => `M${x} ${y}q2 -3 4 0q2 -3 4 0q-1 3 -4 2q-3 1 -4 -2Z`).join('')} fill="none" stroke={GOLD} strokeWidth={1.1} />
          {[0, 1, 2].map((i) => <path key={i} d={`M${-wide + 1} ${hem - 4 - i * 3}Q${-wide / 2} ${hem - 7 - i * 3} 0 ${hem - 2 - i * 3}T${wide - 1} ${hem - 4 - i * 3}`} fill="none" stroke={['#2f6fb5', '#f4f1ec', '#3f9a5c'][i]} strokeWidth={1.6} />)}
          <WrapCollar band={dark} under="#f4f1ec" width={5} />
          <path d="M7 -103L-4 -78" stroke={GOLD} strokeWidth={1} strokeDasharray="1.5 1.5" />
          <path d={sash(waist, belt, belt + 7)} fill={female ? '#c8384a' : '#3a2a22'} {...line} strokeWidth={1.4} />
          {[-6, 0, 6].map((x) => <rect key={x} x={x - 1.8} y={belt + 1.5} width={3.6} height={4} rx={0.8} fill="#57b38a" stroke={INK} strokeWidth={0.7} />)}
          {female
            ? <path d={`M-4 ${belt + 7}q-2 14 -5 28M4 ${belt + 7}q2 12 4 24`} fill="none" stroke="#c8384a" strokeWidth={2} strokeLinecap="round" />
            : <g><circle cx={0} cy={-46} r={7.5} fill={tint(color, 0.15)} stroke={GOLD} strokeWidth={1.6} /><path d="M-4 -43q-2 -6 3 -7q5 -1 4 4q-1 3 -4 2q2 -2 0 -3" fill="none" stroke={GOLD} strokeWidth={1.4} strokeLinecap="round" /></g>}
          <path d={`${flower(-11, -88, 1.6)}${flower(12, -64, 1.6)}`} fill={GOLD} opacity={0.8} />
        </g>
      )
    }
    case 'royal-gown':
      return <RoyalGown look={look} shape={shape} bust={bust} waist={waist} wide={wide} hem={hem} />
  }
}

/** A starched white ruff of little round pleats. */
function Ruff() {
  return (
    <g>
      <ellipse cy={-104} rx={14} ry={5} fill="#fdfbf4" {...line} strokeWidth={1.4} />
      <path d={Array.from({ length: 9 }, (_, i) => `M${-12 + i * 3} -107.5q1.5 3.5 0 7`).join('')} fill="none" stroke="#c9c2b6" strokeWidth={0.9} />
    </g>
  )
}

/** The short line where the breasts meet, from the neckline downward. */
const cleft = (from: number, depth: number, skin: string) => (
  <path d={`M-2.4 ${from}Q-0.4 ${from + depth / 2} 0 ${from + depth}M2.4 ${from}Q0.4 ${from + depth / 2} 0 ${from + depth}`} fill="none" stroke={tint(skin, -0.35)} strokeWidth={1.3} strokeLinecap="round" />
)

/** Renaissance gown: square neckline, a laced stomacher, a skirt open in front over a gold underskirt. */
function RenaissanceGown({ look, shape, bust, wide, hem }: { look: Dressed; shape: Shape; bust: number; wide: number; hem: number }) {
  const color = look.topColor
  const neck = bust ? shape.y - shape.r * 0.35 : -92
  const half = bust ? shape.x + shape.r * 0.55 : 11
  const under = tint(GOLD, 0.25)
  return (
    <g>
      <path d={`M0 -60L${-wide * 0.5} ${hem + 1}Q0 ${hem + 5} ${wide * 0.5} ${hem + 1}Z`} fill={under} {...line} strokeWidth={1.5} />
      <path d={`M-4 -40L${-wide * 0.3} ${hem}M4 -40L${wide * 0.3} ${hem}M0 -40V${hem + 3}`} fill="none" stroke={tint(GOLD, -0.25)} strokeWidth={1} />
      <path d={`M${-wide + 6} ${hem - 2}Q${-wide * 0.7} -30 -8 -56M${wide - 6} ${hem - 2}Q${wide * 0.7} -30 8 -56`} fill="none" stroke={tint(color, -0.4)} strokeWidth={1.2} />
      <path d={`M-9 ${neck + 1}H9L0 -58Z`} fill={tint(color, 0.35)} {...line} strokeWidth={1.4} />
      <path d={Array.from({ length: 4 }, (_, i) => { const y = neck + 5 + i * 6; const w = 6 - i * 1.3; return `M${-w} ${y}L${w} ${y + 4}M${w} ${y}L${-w} ${y + 4}` }).join('')} stroke={INK} strokeWidth={0.8} />
      <path d={`M${-half} -101V${neck}H${half}V-101Q0 -97 ${-half} -101Z`} fill={look.skin} />
      <path d={`M${-half} -101V${neck}H${half}V-101`} fill="none" stroke={GOLD} strokeWidth={2} strokeLinejoin="round" />
      {bust > 0 && cleft(neck - 3 - bust, 3 + bust, look.skin)}
    </g>
  )
}

/** Royal ball gown: a boned push-up corset with a plunging V to the waist trimmed in jewels, a pointed jewelled waist, and an overskirt drawn back over a lace underskirt. */
function RoyalGown({ look, shape, bust, waist, wide, hem }: { look: Dressed; shape: Shape; bust: number; waist: number; wide: number; hem: number }) {
  const color = look.topColor
  const edge = tint(color, -0.4)
  // Points along each edge of the V, for the jewels.
  const jewels = [-1, 1].flatMap((s) => [0.15, 0.32, 0.5, 0.68, 0.85].map((t) => {
    const [ax, ay, cx, cy, bx, by] = [s * -11, -100, s * -5, -78, 0, ROYAL_V]
    return [(1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx - s * 1.6, (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * by] as const
  }))
  const under = tint(color, 0.6)
  return (
    <g>
      <path d={`M0 -58L${-wide * 0.42} ${hem + 1}Q0 ${hem + 5} ${wide * 0.42} ${hem + 1}Z`} fill={under} {...line} strokeWidth={1.5} />
      {[0.15, 0.4, 0.65, 0.9].map((t) => <path key={t} d={`M${-wide * 0.42 * t} ${hem - 2}Q${-wide * 0.2 * t} ${hem - 6} 0 ${hem - 1}`} fill="none" stroke={tint(color, 0.25)} strokeWidth={0.9} />)}
      <path d={`M${-wide * 0.42 + 2} ${hem - 1}Q0 ${hem + 3} ${wide * 0.42 - 2} ${hem - 1}`} fill="none" stroke={GOLD} strokeWidth={2} strokeDasharray="0.1 2.6" strokeLinecap="round" />
      {/* Deep folds in the overskirt. */}
      <path d={`M${-wide + 8} ${hem - 2}Q${-wide * 0.55} -26 -10 -56M${-wide * 0.72} ${hem}Q${-wide * 0.4} -24 -6 -54M${wide - 8} ${hem - 2}Q${wide * 0.55} -26 10 -56M${wide * 0.72} ${hem}Q${wide * 0.4} -24 6 -54`} fill="none" stroke={edge} strokeWidth={1.3} strokeLinecap="round" />
      <path d={`M${-wide + 2} ${hem - 3}Q0 ${hem + 4} ${wide - 2} ${hem - 3}`} fill="none" stroke={GOLD} strokeWidth={2.2} />
      {[-1, 1].map((s) => <path key={s} d={`${flower(s * wide * 0.42, -18, 2.6)}${flower(s * wide * 0.3, -36, 2)}`} fill="#f4d6e0" stroke={edge} strokeWidth={0.6} />)}
      {/* Boning of the corset and the pointed waist set with jewels. */}
      <path d={`M${-shape.x} ${shape.y + shape.r}L-6 -68M${shape.x} ${shape.y + shape.r}L6 -68M${-waist + 1} ${shape.y + shape.r + 2}L${-waist + 3} -70M${waist - 1} ${shape.y + shape.r + 2}L${waist - 3} -70`} fill="none" stroke={edge} strokeWidth={1} opacity={bust ? 1 : 0} />
      <path d={`M${-waist - 1.5} -70L0 -56L${waist + 1.5} -70`} fill="none" stroke={GOLD} strokeWidth={2.8} strokeLinejoin="round" />
      {[-8, 0, 8].map((x) => <circle key={x} cx={x} cy={-70 + 14 * (1 - Math.abs(x) / (waist + 1.5)) - 1} r={1.5} fill="#fdfbf4" stroke={INK} strokeWidth={0.7} />)}
      {jewels.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={1.1} fill="#fdfbf4" stroke={GOLD} strokeWidth={0.6} />)}
    </g>
  )
}
