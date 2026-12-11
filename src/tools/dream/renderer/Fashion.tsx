/**
 * Women's fashion tops and one-pieces: the cloth shape each one cuts out of the torso (`cut`, a clip region; skin shows
 * outside it) and the trims drawn over it. Sizes follow the bust (`bustShape`): circle centres (±x, y), radius r.
 */
import type { bustShape } from './Bust'
import { INK, line, tint } from './ink'

type Shape = ReturnType<typeof bustShape>

/** Cloth regions, as SVG paths for an even-odd clip. `hem` is the bottom edge of the top. */
export function fashionCut(top: string, { r, x, y }: Shape, hem: number): string | null {
  switch (top) {
    // Strapless tube: from just above the bust line to a cropped hem above the navel.
    case 'tube': return `M-60 ${y - r * 0.5}Q0 ${y - r * 0.5 + 1.5} 60 ${y - r * 0.5}V-70H-60Z`
    // Halter: a band round the neck widening over the bust, bare shoulders, a keyhole between the breasts.
    case 'halter': return `M-3.5 -104H3.5L${x + r + 3} ${y + r * 0.7}V-70H${-x - r - 3}V${y + r * 0.7}Z`
      + `M0 ${y - r * 0.85}Q3 ${y - r * 0.2} 0 ${y + r * 0.35}Q-3 ${y - r * 0.2} 0 ${y - r * 0.85}Z`
    // Corset: a sweetheart neckline dipping between the cups, down to the waist.
    case 'corset': return `M-60 ${y - r * 0.2}H${-x - r}Q${-x - r * 0.2} ${y - r * 1.05} ${-x * 0.3} ${y - r * 0.55}Q0 ${y - r * 0.15} ${x * 0.3} ${y - r * 0.55}`
      + `Q${x + r * 0.2} ${y - r * 1.05} ${x + r} ${y - r * 0.2}H60V0H-60Z`
    // Off the shoulder: a straight elastic neckline across the upper arms.
    case 'off-shoulder': return 'M-60 -95Q0 -90.5 60 -95V0H-60Z'
    // Cropped blazer worn open over a bra.
    case 'blazer-bra': return `M-60 -120H60V0H-60Z${blazerOpening({ r, x, y }, hem)}`
    default: return null
  }
}

/** The front opening of the open blazer: wide over the bust so the bra shows, narrowing to the hem. */
const blazerOpening = ({ r, x, y }: Shape, hem: number) =>
  `M-8 -103L${-x - r * 0.45} ${y - r * 0.2}L${-x * 0.55} ${y + r + 4}L-9 ${hem + 1}H9L${x * 0.55} ${y + r + 4}L${x + r * 0.45} ${y - r * 0.2}L8 -103Z`

/** Depth of the one-piece swimsuit's plunge: just under the bust. */
export const swimsuitTip = ({ r, y }: Shape) => Math.min(-66, y + r + 4)

/** The short line where the breasts meet, above a low neckline. */
function Cleft({ shape, skin, from }: { shape: Shape; skin: string; from: number }) {
  // Only above the neckline: from a little over it down to the edge of the cloth.
  const bottom = Math.min(from - 0.5, shape.y + shape.r * 0.2)
  const top = Math.min(bottom - 3, from - 2 - shape.r * 0.3)
  return <path d={`M-2.4 ${top}Q-0.4 ${(top + bottom) / 2} 0 ${bottom}M2.4 ${top}Q0.4 ${(top + bottom) / 2} 0 ${bottom}`} fill="none" stroke={tint(skin, -0.35)} strokeWidth={1.3} strokeLinecap="round" />
}

/** Trims, seams and details drawn over each top. */
export function FashionTrim({ top, shape, color, skin, hem }: { top: string; shape: Shape; color: string; skin: string; hem: number }) {
  const { r, x, y } = shape
  const edge = tint(color, -0.4)
  const stroke = { fill: 'none', stroke: edge, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  switch (top) {
    case 'tube': {
      const t = y - r * 0.5
      return (
        <g>
          <Cleft shape={shape} skin={skin} from={t} />
          <path d={`M${-x - r - 1} ${t}Q0 ${t + 1.5} ${x + r + 1} ${t}M-13 -70Q0 -68.5 13 -70`} {...stroke} strokeWidth={2} />
          {/* Shirring across the band. */}
          <path d={`M-14 ${t + 6}q7 1.5 14 0q7 1.5 14 0M-13 -75q6.5 1.4 13 0q6.5 1.4 13 0`} fill="none" stroke={tint(color, 0.35)} strokeWidth={1} strokeLinecap="round" />
        </g>
      )
    }
    case 'halter':
      return (
        <g>
          <path d={`M-3.5 -104L${-x - r - 3} ${y + r * 0.7}M3.5 -104L${x + r + 3} ${y + r * 0.7}M${-x - r - 3} -70Q0 -68.5 ${x + r + 3} -70`} {...stroke} strokeWidth={1.8} />
          <path d={`M0 ${y - r * 0.85}Q3 ${y - r * 0.2} 0 ${y + r * 0.35}Q-3 ${y - r * 0.2} 0 ${y - r * 0.85}Z`} {...stroke} strokeWidth={1.3} />
          <path d="M-3.5 -104.5Q0 -102.5 3.5 -104.5" {...stroke} strokeWidth={3} />
        </g>
      )
    case 'corset': {
      const top0 = y - r * 0.15
      const rows = Array.from({ length: Math.max(3, Math.floor((hem - 4 - (y + r * 0.4)) / 5)) }, (_, i) => y + r * 0.4 + i * 5)
      return (
        <g>
          <Cleft shape={shape} skin={skin} from={top0} />
          <path d={`M${-x - r} ${y - r * 0.2}Q${-x - r * 0.2} ${y - r * 1.05} ${-x * 0.3} ${y - r * 0.55}Q0 ${y - r * 0.15} ${x * 0.3} ${y - r * 0.55}Q${x + r * 0.2} ${y - r * 1.05} ${x + r} ${y - r * 0.2}`} {...stroke} strokeWidth={2} />
          {/* Boning and the front lacing. */}
          <path d={`M-9 ${y + r * 0.6}V${hem - 2}M9 ${y + r * 0.6}V${hem - 2}M-3 ${y + r * 0.3}V${hem - 1}M3 ${y + r * 0.3}V${hem - 1}`} {...stroke} strokeWidth={1.1} opacity={0.7} />
          <path d={rows.map((ry) => `M-3 ${ry}L3 ${ry + 4}M3 ${ry}L-3 ${ry + 4}`).join('')} fill="none" stroke={tint(color, 0.6)} strokeWidth={1.1} strokeLinecap="round" />
        </g>
      )
    }
    case 'off-shoulder':
      return (
        <g>
          {r > 8 && <Cleft shape={shape} skin={skin} from={-92} />}
          {/* A ruffle along the neckline. */}
          <path d={Array.from({ length: 12 }, (_, i) => { const x0 = -27 + i * 4.5; return `M${x0} ${-95 + 2.25 * (1 - ((x0 + 2.25) / 60) ** 2)}q2.25 3.5 4.5 0` }).join('')} fill={tint(color, 0.25)} {...line} strokeWidth={1.2} />
        </g>
      )
    case 'blazer-bra':
      return (
        <g>
          <path d={blazerOpening(shape, hem)} fill="none" {...line} strokeWidth={1.6} />
          <path d={`M-8 -103L-13 -97L${-x - r * 0.45} ${y - r * 0.2}ZM8 -103L13 -97L${x + r * 0.45} ${y - r * 0.2}Z`} fill={tint(color, 0.12)} {...line} strokeWidth={1.4} />
          <circle cx={-12} cy={hem - 6} r={1.5} fill={INK} />
        </g>
      )
    case 'slip-dress':
      return <path d={`M-10 -84Q-13 -66 -15 ${hem - 3}M8 -78Q11 -60 13 ${hem - 4}M${-17} ${hem - 2}Q0 ${hem + 4} 17 ${hem - 2}`} fill="none" stroke={tint(color, 0.5)} strokeWidth={1.5} strokeLinecap="round" opacity={0.8} />
    case 'qipao':
      return (
        <g>
          {/* Mandarin collar, the curved placket with frog buttons, a gold print and the slit edges. */}
          <path d="M-7.5 -110H7.5V-102.5Q0 -100 -7.5 -102.5Z" fill={color} {...line} strokeWidth={1.6} />
          <path d="M0 -101.5Q9 -97 16 -92" {...stroke} strokeWidth={1.8} />
          {[[4, -99], [10, -95.5]].map(([bx, by]) => <path key={bx} d={`M${bx! - 2} ${by}h4M${bx} ${by! - 1.5}v3`} stroke="#e0b44c" strokeWidth={1.4} strokeLinecap="round" />)}
          <g fill="#e8c66a" opacity={0.75}>
            {[[-11, -84], [6, -72], [-9, -56], [9, -40], [-12, -26]].map(([fx, fy]) => <path key={`${fx}${fy}`} d={`M${fx} ${fy! - 3}q2 1 0 3q2 -1 3 0q-2 1 0 3q-1 -2 -3 0q0 -2 -3 0q1 -2 0 -3q2 1 3 0Z`} />)}
          </g>
          <path d={`M13 -48Q7 -28 5 ${hem + 3}M13 -48Q${17 * 0.62} -26 14 ${hem}`} {...stroke} strokeWidth={1.6} />
        </g>
      )
    default:
      return null
  }
}

/** A tiny string bikini top: small triangles over the bust, ties round the neck, across the back and between the cups. */
export function MicroBikini({ shape, color, skin }: { shape: Shape; color: string; skin: string }) {
  const { r, x, y } = shape
  const trim = tint(color, -0.35)
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Cleft shape={shape} skin={skin} from={y + r * 0.2} />
      {[-1, 1].map((s) => {
        const apex: [number, number] = [s * x, y - r * 0.55]
        const inner: [number, number] = [s * Math.max(1.6, x - r * 0.55), y + r * 0.42]
        const outer: [number, number] = [s * (x + r * 0.58), y + r * 0.38]
        return (
          <g key={s}>
            <path d={`M${apex}L${s * 7.5} -103M${outer}L${s * (x + r * 0.98)} ${y + r * 0.42}`} stroke={color} strokeWidth={1.1} fill="none" />
            <path d={`M${apex}Q${s * (x + r * 0.45)} ${y - r * 0.1} ${outer}Q${s * x} ${y + r * 0.62} ${inner}Q${s * (x - r * 0.45)} ${y - r * 0.1} ${apex}Z`} fill={color} stroke={trim} strokeWidth={1.2} />
          </g>
        )
      })}
      <path d={`M${-Math.max(1.6, x - r * 0.55)} ${y + r * 0.42}L${Math.max(1.6, x - r * 0.55)} ${y + r * 0.42}`} stroke={color} strokeWidth={1.1} />
    </g>
  )
}
