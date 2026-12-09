/** The plant-care part shared by the app and the web page: pouring water, the plant stretching, sparkling flowers. */
import type { Care as CareKind } from './cheer'
import type { View } from '../../../../core/renderer/motion/canvas'
import { CanIcon } from './Tools'

export const POUR_MS = 1600
export const FRAME: View = [0, 0, 200, 230]
/** Canopy height by stage, so the sparkle burst goes off in the right place. */
export const CROWN_Y = [140, 130, 116, 96, 88]

/** The plant stretches: dips for momentum, reaches high then returns to its old posture. Fertiliser makes it stretch harder. */
export function stretch(frame: Element | null, care: CareKind) {
  const reach = care === 'feed' ? 1.2 : 1.13
  frame?.querySelector('.pot-grow')?.animate(
    [{ scale: '1 1' }, { scale: '1.07 0.9', offset: 0.2 }, { scale: `0.94 ${reach}`, offset: 0.48 }, { scale: '1.04 0.96', offset: 0.7 }, { scale: '0.99 1.02', offset: 0.86 }, { scale: '1 1' }],
    { duration: 1000, easing: 'ease-in-out' }
  )
}

export function WateringCan() {
  return (
    <div aria-hidden className="pointer-events-none absolute top-[34%] left-[60%] w-[38%]">
      <CanIcon className="garden-can w-full" />
      {/* The water drop falls from exactly the tip of the spout. */}
      <svg className="absolute top-[60%] -left-[12%] w-1/2 overflow-visible" viewBox="0 0 40 60" fill="#7cc8ff">
        {[[8, 4], [11, 2], [6, 8], [10, 6]].map(([x, y], i) => (
          <circle key={i} className="garden-drop" cx={x} cy={y} r="2.5" style={{ animationDelay: `${0.45 + i * 0.12}s` }} />
        ))}
      </svg>
    </div>
  )
}

