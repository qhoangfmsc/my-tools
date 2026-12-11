/** Footwear, drawn at the ankle along the shin: +x points to the toes, the sole sits around y 9. */
import type { Dressed } from './outfit'
import { INK, line, tint } from './ink'

const FOOT = 'M-6 -3Q0 -5 5 -2Q8 2 14 3.5Q17 5.5 15 8L-5 8Q-8 3 -6 -3Z'
const SHOE = 'M-7 -3Q0 -6 6 -3Q8 1 14 2.5Q18 5 15 9L-6 9Q-9 4 -7 -3Z'
const SOLE = 'M-6.5 6H16Q15 9.5 12 9.5H-4Q-6.5 9 -6.5 6Z'

/** Default colour of each kind when the user has not picked one. Flats used to take a darker shade of the outfit. */
function colorOf(look: Dressed) {
  if (look.shoeColor) return look.shoeColor
  switch (look.shoes) {
    case 'leather': return '#3a2a22'
    case 'boots': return '#6b4226'
    case 'sandals': return tint(look.bottomColor, -0.45)
    case 'heels': return '#c8384a'
    case 'strappy-heels':
    case 'thigh-boots': return '#1f1d24'
    case 'flats': return tint(look.topColor, -0.35)
    default: return '#ece7df'
  }
}

export function Shoe({ look }: { look: Dressed }) {
  const color = colorOf(look)
  const dark = tint(color, -0.35)
  switch (look.shoes) {
    case 'barefoot':
      return (
        <g>
          <path d={FOOT} fill={look.skin} {...line} strokeWidth={1.6} />
          <path d="M9 4.5v2.5M12 5v2.5" stroke={tint(look.skin, -0.35)} strokeWidth={1} strokeLinecap="round" />
        </g>
      )
    case 'sandals':
      return (
        <g>
          <path d={FOOT} fill={look.skin} {...line} strokeWidth={1.6} />
          <path d="M-7 7.5H17Q17 10.5 14 10.5H-5Q-7.5 10 -7 7.5Z" fill={color} {...line} strokeWidth={1.4} />
          <path d="M4 7.5Q6 1 10 3.5M-4 7Q-5 2 -3 -1" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </g>
      )
    case 'heels':
      return (
        <g>
          <path d="M-5 -3Q0 -5 5 -1Q9 3 15 5Q17 7 15 8L3 8Q-1 4 -5 4Z" fill={look.skin} {...line} strokeWidth={1.5} />
          <path d="M-6 -1Q-2 3 3 7.5L16 8Q17 5 13 4Q8 3 4 3Q0 1 -1 -2Z" fill={color} {...line} strokeWidth={1.5} />
          <path d="M-6 0L-5 11H-2.5L-2 3Z" fill={dark} {...line} strokeWidth={1.3} />
          <path d="M-5 -2.5Q0 -3.5 3 -1" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      )
    case 'strappy-heels':
      // Barely-there sandals on a stiletto: thin straps across the toes and round the ankle.
      return (
        <g>
          <path d="M-5 -3Q0 -5 5 -1Q9 3 15 5Q17 7 15 8L3 8Q-1 4 -5 4Z" fill={look.skin} {...line} strokeWidth={1.5} />
          <path d="M-5 6L3 8.5L16 8.5Q17 7 15 7L3 7Z" fill={color} {...line} strokeWidth={1.2} />
          <path d="M-6 3L-5 11H-3L-2.5 5Z" fill={color} {...line} strokeWidth={1.2} />
          <path d="M9 2.5L11 7.5M12.5 4L13.5 7.5M-5.5 -2Q0 -0.5 4 -2.5" fill="none" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )
    case 'thigh-boots':
    case 'boots':
      return (
        <g>
          <path d="M-7.5 -15H6.5V-3Q8 1 14 2.5Q18 5 15 9L-6 9Q-9.5 4 -7.5 -3Z" fill={color} {...line} />
          <path d={SOLE} fill={dark} {...line} strokeWidth={1.4} />
          <path d="M-7 -12H6M2 -3q4 3 8 4" fill="none" stroke={dark} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )
    case 'leather':
      return (
        <g>
          <path d="M-7 -2Q0 -5 6 -2Q9 2 15 3Q19 5.5 16 8.5L-6 8.5Q-9 4 -7 -2Z" fill={color} {...line} />
          <path d="M-6.5 7H16.5Q16 9.5 13 9.5H-4.5Q-6.5 9 -6.5 7Z" fill={dark} {...line} strokeWidth={1.3} />
          <path d="M8 2.5Q11 3 13 4.5" fill="none" stroke={tint(color, 0.6)} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )
    case 'flats':
      return (
        <g>
          <path d={SHOE} fill={color} {...line} />
          <path d={SOLE} fill={INK} {...line} strokeWidth={1.4} />
        </g>
      )
    default:
      return (
        <g>
          <path d={SHOE} fill={color} {...line} />
          <path d={SOLE} fill={tint(color, -0.25)} {...line} strokeWidth={1.4} />
          <path d="M2 -1.5l5 2M0 1.5l5 2" stroke={INK} strokeWidth={1.1} />
        </g>
      )
  }
}
