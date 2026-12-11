/** Seasonal outfits: the ao dai for Tet and the long winter knit. Torso coordinates as in `Torso`. */
import { line, tint } from './ink'

const GOLD = '#e8c66a'

/** The ao dai's two long panels, front and back, falling from the waist to the shins with the trousers showing at the slits. */
export function AoDaiFlaps({ color, waist }: { color: string; waist: number }) {
  const w = waist - 1
  return (
    <g>
      {/* The back panel peeks out a little wider and darker behind the front one. */}
      <path d={`M${-w - 1} -62L${-w - 5} -9Q0 -5 ${w + 5} -9L${w + 1} -62Z`} fill={tint(color, -0.25)} {...line} />
      <path d={`M${-w} -62L${-w - 2.5} -12Q0 -8.5 ${w + 2.5} -12L${w} -62Z`} fill={color} {...line} />
      <path d={`M${-w + 3} -40L${-w + 2} -16M${w - 3} -44L${w - 2} -16`} fill="none" stroke={tint(color, 0.35)} strokeWidth={1.4} strokeLinecap="round" />
      <g fill={GOLD} opacity={0.8}>
        {[[-4, -48], [5, -36], [-5, -24], [4, -16]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y! - 3}q2 1 0 3q2 -1 3 0q-2 1 0 3q-1 -2 -3 0q0 -2 -3 0q1 -2 0 -3q2 1 3 0Z`} />)}
      </g>
    </g>
  )
}

/** Mandarin collar, the curved fastening across to the right armpit with its buttons, and a gold print on the bodice. */
export function AoDaiTrim({ color }: { color: string }) {
  return (
    <g>
      <path d="M-7.5 -111H7.5V-102.5Q0 -100 -7.5 -102.5Z" fill={color} {...line} strokeWidth={1.6} />
      <path d="M-7 -108H7" stroke={GOLD} strokeWidth={1.2} />
      <path d="M0 -101.5Q9 -97 16 -92" fill="none" stroke={tint(color, -0.4)} strokeWidth={1.8} strokeLinecap="round" />
      {[[5, -99], [11, -95.5]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.2} fill={GOLD} />)}
      <g fill={GOLD} opacity={0.8}>
        {[[-10, -86], [8, -76], [-8, -66]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y! - 3}q2 1 0 3q2 -1 3 0q-2 1 0 3q-1 -2 -3 0q0 -2 -3 0q1 -2 0 -3q2 1 3 0Z`} />)}
      </g>
    </g>
  )
}

/** Turtleneck, two cable-knit braids down the front and a ribbed hem on the long sweater. */
export function SweaterKnit({ color, wide, hem }: { color: string; wide: number; hem: number }) {
  const dark = tint(color, -0.35)
  const cable = (x: number) => Array.from({ length: Math.floor((hem + 92) / 7) }, (_, i) => {
    const y = -92 + i * 7
    return `M${x - 2.5} ${y}Q${x + 2.5} ${y + 3.5} ${x - 2.5} ${y + 7}M${x + 2.5} ${y}Q${x - 2.5} ${y + 3.5} ${x + 2.5} ${y + 7}`
  }).join('')
  return (
    <g>
      <path d="M-8.5 -113H8.5V-101Q0 -97.5 -8.5 -101Z" fill={color} {...line} strokeWidth={1.6} />
      <path d="M-5 -112V-100M-1.7 -112V-99M1.7 -112V-99M5 -112V-100" stroke={dark} strokeWidth={0.9} />
      <path d={`${cable(-7)}${cable(7)}`} fill="none" stroke={dark} strokeWidth={1.1} strokeLinecap="round" opacity={0.75} />
      <path d={`M${-wide + 1} ${hem - 4}Q0 ${hem + 1} ${wide - 1} ${hem - 4}`} fill="none" stroke={dark} strokeWidth={1.4} />
      <path d={Array.from({ length: Math.floor(wide / 2.5) * 2 }, (_, i) => { const x = -wide + 2 + i * 2.5; return `M${x} ${hem - 3.5 + 2.5 * (x / wide) ** 2}v3` }).join('')} stroke={dark} strokeWidth={0.8} />
    </g>
  )
}
