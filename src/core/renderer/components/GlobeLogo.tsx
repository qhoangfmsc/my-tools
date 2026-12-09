import type { ReactNode } from 'react'
import { LAND_PATHS } from '../../shared/globe'

const INK = '#222a39'
const fade = (shown: boolean) => ({ opacity: shown ? 1 : 0, transition: 'opacity 0.12s ease' })

/**
 * A Globe like the logo but drawn in SVG so facial expressions can change: `happy` is eyes squeezed shut with a smile.
 * `back` and `front` are costumes behind and in front of the Globe, drawn overflowing the frame.
 */
export function GlobeLogo({ size, happy, className = '', back, front }: { size: number; happy: boolean; className?: string; back?: ReactNode; front?: ReactNode }) {
  return (
    <svg viewBox="40 30 140 140" width={size} height={size} className={`overflow-visible ${className}`} aria-hidden>
      <defs>
        <clipPath id="logo-ball"><circle cx="110" cy="100" r="68" /></clipPath>
        <radialGradient id="logo-sea" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#aee3ff" /><stop offset="1" stopColor="#3f8ae0" /></radialGradient>
      </defs>
      {back}
      <circle cx="110" cy="100" r="68" fill="url(#logo-sea)" />
      <g clipPath="url(#logo-ball)" fill="#8fdc8f">
        <g transform="translate(20 0)">{LAND_PATHS.map((d) => <path key={d} d={d} />)}</g>
      </g>
      <circle cx="110" cy="100" r="68.5" fill="none" stroke="#2f6fbe" strokeWidth="3" />
      <ellipse cx="82" cy="60" rx="17" ry="9" fill="#fff" opacity="0.5" transform="rotate(-35 82 60)" />
      <g style={fade(!happy)}>
        <g fill={INK}><ellipse cx="89" cy="97" rx="8.5" ry="10.5" /><ellipse cx="131" cy="97" rx="8.5" ry="10.5" /></g>
        <g fill="#fff"><circle cx="92" cy="93" r="3.6" /><circle cx="134" cy="93" r="3.6" /><circle cx="86" cy="101" r="1.7" /><circle cx="128" cy="101" r="1.7" /></g>
      </g>
      <path d="M80 100q9 -12 18 0M122 100q9 -12 18 0" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" style={fade(happy)} />
      <path d="M97 111q13 3 26 0q-2 19 -13 19t-13 -19z" fill="#7a2f45" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M102 125q8 -8 16 0q-8 7 -16 0z" fill="#ff8fa8" />
      <g fill="#ff8fb1" style={{ opacity: happy ? 1 : 0.8, transition: 'opacity 0.12s ease' }}>
        <ellipse cx="72" cy="114" rx="10" ry="6" /><ellipse cx="148" cy="114" rx="10" ry="6" />
      </g>
      {front}
    </svg>
  )
}
