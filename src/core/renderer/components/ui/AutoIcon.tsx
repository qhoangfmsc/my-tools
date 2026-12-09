import { createLucideIcon } from 'lucide-react'

// The letter "A" inside two circling arrows: the familiar symbol of automatic mode.
const ring: Parameters<typeof createLucideIcon>[1] = [
  ['path', { d: 'M3 12a9 9 0 0 1 15.5-6.2L21 8', key: 'top' }],
  ['path', { d: 'M21 3v5h-5', key: 'top-head' }],
  ['path', { d: 'M21 12a9 9 0 0 1-15.5 6.2L3 16', key: 'bottom' }],
  ['path', { d: 'M3 21v-5h5', key: 'bottom-head' }],
  ['path', { d: 'm8.8 15.5 3.2-7 3.2 7', key: 'a' }],
  ['path', { d: 'M10 13.2h4', key: 'a-bar' }]
]

export const AutoOn = createLucideIcon('AutoOn', ring)
export const AutoOff = createLucideIcon('AutoOff', [...ring, ['path', { d: 'M3 3l18 18', key: 'slash' }]])
