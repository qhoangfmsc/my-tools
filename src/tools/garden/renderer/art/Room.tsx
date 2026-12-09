/** The room: wall, floor, a window onto the real sky, ceiling lamp, a large item on the left and the pet on the right. */
import { memo, type CSSProperties } from 'react'
import type { DecorKind } from '../../shared/catalog'
import { petMood } from '../../shared/pet'
import type { Period, Sky } from '../../shared/weather'
import { Backdrop } from './Backdrop'
import { Corner, Lamp } from './Furniture'
import { Pet } from './Pet'

export const WALLS: Record<string, CSSProperties> = {
  'wall-cream': { background: '#f3dfc1' },
  'wall-mint': { background: 'repeating-linear-gradient(90deg, #bfe3d2 0 26px, #cdebdd 26px 52px)' },
  'wall-pink': { background: 'radial-gradient(#fbe3ea 5px, transparent 6px) 0 0 / 40px 40px, #f2c4d2' },
  'wall-blue': { background: 'linear-gradient(#9cc7e4, #bcdcf0)' },
  'wall-brick': { background: 'linear-gradient(#e8cdbb 3px, transparent 3px) 0 0 / 100% 24px, linear-gradient(90deg, #e8cdbb 3px, transparent 3px) 0 0 / 52px 48px, linear-gradient(90deg, #e8cdbb 3px, transparent 3px) 26px 24px / 52px 48px, #c9806a' },
  'wall-lavender': { background: 'linear-gradient(90deg, rgb(255 255 255 / 0.45) 3px, transparent 3px) 0 0 / 34px 100%, #d8caf1' },
  'wall-gingham': { background: 'linear-gradient(90deg, rgb(240 180 40 / 0.22) 50%, transparent 0) 0 0 / 44px 44px, linear-gradient(rgb(240 180 40 / 0.22) 50%, transparent 0) 0 0 / 44px 44px, #fff4d2' },
  'wall-sage': { background: 'repeating-linear-gradient(90deg, transparent 0 34px, rgb(60 90 60 / 0.22) 34px 37px) bottom / 100% 52% no-repeat, linear-gradient(transparent 48%, #6f8f6c 48%, #6f8f6c calc(48% + 7px), #9dbb98 calc(48% + 7px)), #dde9d5' },
  'wall-sunset': { background: 'linear-gradient(#ffb08a, #ffd9a2 55%, #f5bfd3)' },
  'wall-night': { background: 'radial-gradient(#ffe9a3 1.5px, transparent 2.5px) 0 0 / 46px 54px, radial-gradient(#fff 1px, transparent 2px) 23px 27px / 46px 54px, #4a4f86' }
}

export const FLOORS: Record<string, CSSProperties> = {
  'floor-wood': { background: 'repeating-linear-gradient(90deg, transparent 0 88px, #a8703f 88px 91px), repeating-linear-gradient(#d29a63 0 24px, #c68b53 24px 48px)' },
  'floor-tile': { background: 'repeating-conic-gradient(#f4f1ea 0 25%, #9fb8c9 0 50%) 0 0 / 56px 56px' },
  'floor-grass': { background: 'radial-gradient(#a4dc74 3px, transparent 4px) 0 0 / 22px 18px, #7cbd55' },
  'floor-carpet': { background: 'repeating-linear-gradient(45deg, #f59ab5 0 14px, #f7a9c0 14px 28px)' },
  'floor-walnut': { background: 'repeating-linear-gradient(90deg, transparent 0 88px, #4b2f1f 88px 91px), repeating-linear-gradient(#7c5139 0 24px, #704732 24px 48px)' },
  'floor-stone': { background: 'radial-gradient(ellipse 20px 14px, #cbc6be 90%, transparent) 0 0 / 46px 34px, radial-gradient(ellipse 18px 13px, #b6b0a7 90%, transparent) 23px 17px / 46px 34px, #8e8880' },
  'floor-tatami': { background: 'repeating-linear-gradient(90deg, transparent 0 128px, #607c46 128px 136px), repeating-linear-gradient(#d6d295 0 3px, #c8c481 3px 6px)' },
  'floor-herring': { background: 'linear-gradient(135deg, #d6a268 25%, transparent 25%) -24px 0 / 48px 48px, linear-gradient(225deg, #d6a268 25%, transparent 25%) -24px 0 / 48px 48px, linear-gradient(315deg, #d6a268 25%, transparent 25%) 0 0 / 48px 48px, linear-gradient(45deg, #d6a268 25%, transparent 25%) 0 0 / 48px 48px, #b57c46' },
  'floor-candy': { background: 'repeating-conic-gradient(#ffcfe2 0 25%, #bde6ff 0 50%) 0 0 / 56px 56px' },
  'floor-marble': { background: 'linear-gradient(115deg, transparent 40%, #d6d3cf 41%, transparent 43%) 0 0 / 170px 100%, linear-gradient(60deg, transparent 55%, #dedad5 56%, transparent 59%) 0 0 / 230px 100%, #f4f2ee' }
}

// The clock ticks every second but the room does not change by the second: no rebuilding.
export const Room = memo(function Room({ period, sky, decor }: { period: Period; sky: Sky; decor: Record<DecorKind, string> }) {
  const night = period === 'night'
  const mood = petMood(period, sky)
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={WALLS[decor.wall]} />
      <div className="absolute top-[22%] right-[13%] aspect-[10/11] w-[min(28%,170px)] overflow-hidden rounded-t-[999px] rounded-b-lg border-[6px] border-white shadow-md">
        <Backdrop period={period} sky={sky} />
        <span className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-white" />
        <span className="absolute inset-x-0 top-[56%] h-1 bg-white" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[180px]" style={FLOORS[decor.floor]} />
      {/* Skirting board. */}
      <div className="absolute inset-x-0 bottom-[180px] h-2.5 bg-white/80 shadow-sm" />
      <Corner id={decor.corner} className="absolute bottom-[138px] left-[3%] h-[min(40%,230px)] w-[min(30%,165px)] drop-shadow-md" />
      {/* When it rains, go sit right under the window. */}
      <Pet id={decor.pet} mood={mood} className={`absolute bottom-[108px] w-[min(28%,160px)] will-change-transform ${mood === 'watch' ? 'right-[13%]' : 'right-[3%]'}`} />
      {night && <div className="absolute inset-0 bg-indigo-950/40" />}
      {night && <div className="absolute inset-x-0 top-0 h-3/4" style={{ background: 'radial-gradient(ellipse 45% 70% at 50% 14%, rgb(255 214 130 / 0.45), transparent 70%)' }} />}
      <Lamp id={decor.lamp} className="absolute top-0 left-1/2 h-[min(17%,100px)] w-[100px] -translate-x-1/2" />
    </div>
  )
})
