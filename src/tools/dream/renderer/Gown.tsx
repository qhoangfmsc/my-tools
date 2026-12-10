/** Pieces of the evening gown: the thigh-high slit, the train lying on the floor and the beads sparkling over the fabric. */
import { line, tint } from './ink'

/** Depth of the gown's V neckline: just below the bust. */
export const GOWN_V = -66

/** The slit up one side of the skirt to the thigh (a closed hole), so the leg behind shows. */
export const gownSlit = (wide: number, hem: number) => `M13 -48Q7 -28 5 ${hem + 14}H${wide + 16}Q${wide * 0.62} -26 13 -48Z`

/** The long train spreading out on the floor behind the left side of the skirt. */
export function Train({ wide, hem, color }: { wide: number; hem: number; color: string }) {
  return <path d={`M${-wide + 6} ${hem - 22}Q${-wide - 10} ${hem - 2} ${-wide - 26} ${hem + 7}Q${-wide + 4} ${hem + 11} 6 ${hem + 5}Z`} fill={tint(color, -0.18)} {...line} />
}

/** A tiny four-point sparkle. */
const star = (x: number, y: number, size: number) => `M${x} ${y - size}L${x + size * 0.3} ${y - size * 0.3}L${x + size} ${y}L${x + size * 0.3} ${y + size * 0.3}L${x} ${y + size}L${x - size * 0.3} ${y + size * 0.3}L${x - size} ${y}L${x - size * 0.3} ${y - size * 0.3}Z`

/** Beads scattered over the bodice and skirt (kept inside the dress outline), with a few brighter sparkles. */
export function Beads({ color, waist, waistY, wide, hem }: { color: string; waist: number; waistY: number; wide: number; hem: number }) {
  const bead = tint(color, 0.6)
  const dots: [number, number, number][] = []
  for (let i = 0; i < 70; i++) {
    // A fixed scatter (golden-angle steps) so the beads stay put from frame to frame.
    const y = -94 + ((i * 0.618) % 1) * (hem + 90)
    const half = y < waistY ? waist + 2 : waist + ((wide - waist) * (y - waistY)) / (hem - waistY)
    const x = (((i * 0.381) % 1) * 2 - 1) * (half - 3)
    dots.push([x, y, i % 9])
  }
  return (
    <g>
      {dots.map(([x, y, k]) => k === 0
        ? <path key={`${x}${y}`} d={star(x, y, 2.6)} fill="#fffdf4" />
        : <circle key={`${x}${y}`} cx={x} cy={y} r={k % 3 === 0 ? 1.1 : 0.7} fill={bead} opacity={0.9} />)}
    </g>
  )
}

/** Edges of the slit and a beaded band along the hem. */
export function GownTrim({ wide, hem, color }: { wide: number; hem: number; color: string }) {
  const edge = tint(color, -0.4)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={`M13 -48Q7 -28 5 ${hem + 3}M13 -48Q${wide * 0.62} -26 ${wide - 3} ${hem}`} stroke={edge} strokeWidth={1.8} />
      <path d={`M${-wide + 3} ${hem - 3}Q-4 ${hem + 4} 4 ${hem + 3}`} stroke={tint(color, 0.6)} strokeWidth={2.2} strokeDasharray="0.1 3.2" />
    </g>
  )
}
