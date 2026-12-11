/** Beards and moustaches of the hand-built character, in face coordinates (mouth at y -115, chin about -101). */
import type { Look } from '../shared/types'
import { line } from './ink'

/** The beard part below the mouth, drawn before the face. */
const BEARD: Partial<Record<Look['beard'], string>> = {
  'chinstrap': 'M-36 -138C-36 -112 -20 -97 0 -96C20 -97 36 -112 36 -138C31 -124 24 -121 15 -123Q0 -127 -15 -123C-24 -121 -31 -124 -36 -138Z',
  long: 'M-33 -130C-32 -108 -24 -92 -14 -81Q-7 -72 0 -62Q7 -72 14 -81C24 -92 32 -108 33 -130C26 -119 15 -123 0 -124C-15 -123 -26 -119 -33 -130Z',
  goatee: 'M-9 -107Q0 -103 9 -107Q8 -95 0 -90Q-8 -95 -9 -107Z',
  // A ring round the mouth: the moustache runs down both sides into a short chin beard.
  circle: 'M-11 -118Q-14 -107 -8 -101Q0 -97 8 -101Q14 -107 11 -118Q9.5 -110 8 -108.5Q0 -104 -8 -108.5Q-9.5 -110 -11 -118Z',
  'soul-patch': 'M-3.2 -109.6Q0 -111 3.2 -109.6L0 -103.5Z'
}
const STUBBLE = 'M-33 -127C-30 -114 -22 -109 -12 -106Q0 -101 12 -106C22 -109 30 -114 33 -127C24 -117 14 -123 0 -122C-14 -123 -24 -117 -33 -127Z'
const MUSTACHE = 'M0 -120.5C-5 -124 -12 -121 -14 -115C-9 -118 -4 -117 0 -118C4 -117 9 -118 14 -115C12 -121 5 -124 0 -120.5Z'
/** A few short hairs dotted over the chin, jaw and upper lip. */
const DOTS: [number, number][] = [[-6, -104], [0, -102.5], [6, -104], [-3, -107.5], [3, -107.5], [-8, -119], [-3.5, -119.8], [3.5, -119.8], [8, -119], [-14, -106], [14, -106], [-21, -110], [21, -110]]
const WITH_MUSTACHE: Look['beard'][] = ['mustache', 'goatee', 'chinstrap', 'long', 'circle']

export function Beard({ look }: { look: Look }) {
  if (look.beard === 'stubble') return <path d={STUBBLE} fill={look.beardColor} opacity={0.3} />
  if (look.beard === 'dots') return <g fill={look.beardColor}>{DOTS.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={0.95} />)}</g>
  const shape = BEARD[look.beard]
  if (!shape) return null
  return (
    <g>
      <path d={shape} fill={look.beardColor} {...line} strokeWidth={look.beard === 'soul-patch' ? 1.2 : 2} />
      {/* Leave skin around the mouth so the mouth line does not sink into the beard. */}
      {(look.beard === 'chinstrap' || look.beard === 'long') && <ellipse cy={-112.5} rx={13} ry={8} fill={look.skin} />}
    </g>
  )
}

/** The moustache above the mouth, drawn after the face. */
export function Mustache({ look }: { look: Look }) {
  if (look.beard === 'thin-mustache') return <path d="M-9 -117.4Q-4.5 -120.4 0 -119Q4.5 -120.4 9 -117.4" fill="none" stroke={look.beardColor} strokeWidth={1.7} strokeLinecap="round" />
  return WITH_MUSTACHE.includes(look.beard) ? <path d={MUSTACHE} fill={look.beardColor} {...line} strokeWidth={1.4} /> : null
}
