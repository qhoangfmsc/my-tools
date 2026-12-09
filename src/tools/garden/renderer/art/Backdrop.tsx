/** The sky seen through the window: changes with the time of day and the weather. The whole sky is drawn on one canvas. */
import { useMemo } from 'react'
import { breath, cycle, sprite, times, track, type Painter } from '../../../../core/renderer/motion/canvas'
import { MotionCanvas } from '../../../../core/renderer/motion/MotionCanvas'
import type { Period, Sky } from '../../shared/weather'

const SKIES: Record<Period, [string, string]> = {
  morning: ['#a9dcff', '#fff1d6'],
  noon: ['#6cc4ff', '#d8f3ff'],
  afternoon: ['#ffb27d', '#ffe9c2'],
  night: ['#1d2455', '#4b5596']
}

const spread = (i: number, step: number, offset: number) => ((i * step + offset) % 100) / 100

function stars(): Painter {
  return (g, t, { width, height }) => {
    g.fillStyle = '#fff'
    for (let i = 0; i < 14; i++) {
      g.globalAlpha = 1 - 0.75 * breath(t + (i % 7) / 3, 2.2)
      g.beginPath()
      g.arc(spread(i, 37, 5) * width + 1.5, (((i * 23) % 55) / 100) * height + 1.5, 1.5, 0, Math.PI * 2)
      g.fill()
    }
  }
}

/** A slowly rotating sun with rays, or a crescent moon. The 100×100 frame is 38% of the window's width. */
function sunOrMoon(period: Period): Painter {
  const moon = new Path2D('M62 16A36 36 0 1 0 84 70 30 30 0 0 1 62 16Z')
  return (g, t, { width, height }) => {
    const size = width * 0.38
    g.translate(width * 0.52, height * (period === 'noon' ? 0.06 : 0.16))
    g.scale(size / 100, size / 100)
    if (period === 'night') {
      g.fillStyle = '#fff3b8'
      g.fill(moon)
      return
    }
    g.translate(50, 50)
    g.save()
    g.rotate((t / 20) * Math.PI * 2)
    g.strokeStyle = period === 'afternoon' ? '#ff9d4d' : '#ffd23f'
    g.lineWidth = 5
    g.lineCap = 'round'
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      g.moveTo(Math.cos(a) * 35, Math.sin(a) * 35)
      g.lineTo(Math.cos(a) * 44, Math.sin(a) * 44)
    }
    g.stroke()
    g.restore()
    g.fillStyle = period === 'afternoon' ? '#ffb25c' : '#ffdc5e'
    g.beginPath()
    g.arc(0, 0, 26, 0, Math.PI * 2)
    g.fill()
  }
}

/** [height, width (relative to the window), seconds to drift across, phase offset in seconds]. */
type Lane = readonly [number, number, number, number]
const FAIR: readonly Lane[] = [[0.46, 0.52, 46, 12], [0.66, 0.38, 60, 38]]
const MORE: readonly Lane[] = [[0.08, 0.7, 40, 22], [0.28, 0.6, 52, 4]]

function clouds(lanes: readonly Lane[], fill: string): Painter {
  // Draws a cloud into a stamp then pastes it, so the curves are not recomputed every frame.
  const cloud = () => sprite(`cloud ${fill}`, 330, 165, (g) => {
    g.scale(3, 3)
    g.fillStyle = fill
    g.beginPath()
    for (const [x, y, r] of [[35, 34, 19], [60, 25, 24], [82, 36, 17]] as const) {
      g.moveTo(x + r, y)
      g.arc(x, y, r, 0, Math.PI * 2)
    }
    g.roundRect(18, 34, 80, 19, 9.5)
    g.fill()
  })
  return (g, t, { width, height }) => {
    for (const [top, wide, seconds, lead] of lanes) {
      const w = wide * width
      g.drawImage(cloud(), (-0.75 + 1.8 * cycle(t, seconds, lead / seconds)) * width, top * height, w, w / 2)
    }
  }
}

function rain(color: string): Painter {
  return (g, t, { width, height }) => {
    g.strokeStyle = color
    g.lineWidth = 2
    g.lineCap = 'round'
    g.beginPath()
    for (let i = 0; i < 18; i++) {
      const p = cycle(t, 1, (i % 11) / 11)
      const x = spread(i, 29, 3) * width - 10 * p
      const y = (-0.12 + 1.18 * p) * height
      g.moveTo(x, y)
      g.lineTo(x - 1, y + 11)
    }
    g.stroke()
  }
}

function snow(): Painter {
  return (g, t, { width, height }) => {
    g.fillStyle = '#fff'
    g.beginPath()
    for (let i = 0; i < 14; i++) {
      const p = cycle(t, 6, (i % 9) / 12)
      const x = spread(i, 31, 7) * width - 10 * p
      const y = (-0.12 + 1.18 * p) * height
      g.moveTo(x + 3, y)
      g.arc(x, y, 3, 0, Math.PI * 2)
    }
    g.fill()
  }
}

/** Lightning flashes twice in a row, once every 5 seconds. */
const flash: Painter = (g, t, { width, height }) => {
  g.globalAlpha = track(cycle(t, 5), [[0, 0], [0.9, 0], [0.92, 0.5], [0.94, 0], [0.96, 0.5], [1, 0]])
  g.fillStyle = '#fff'
  g.fillRect(0, 0, width, height)
}

/** Soft strands of mist drifting back and forth. */
const fog: Painter = (g, t, { width, height }) => {
  const band = sprite('fog', 8, 64, (s) => {
    const fill = s.createLinearGradient(0, 0, 0, 64)
    fill.addColorStop(0, 'rgba(255,255,255,0)')
    fill.addColorStop(0.5, 'rgba(255,255,255,0.6)')
    fill.addColorStop(1, 'rgba(255,255,255,0)')
    s.fillStyle = fill
    s.fillRect(0, 0, 8, 64)
  })
  const shift = (breath(t, 18) * 2 - 1) * 0.08 * width
  g.drawImage(band, shift - 0.2 * width, 0.25 * height, 1.4 * width, 0.55 * height)
}

/** The sky colour and strokes of one time of day, one kind of weather. */
export function skyScene(period: Period, sky: Sky): { colors: [string, string]; painters: Painter[] } {
  const night = period === 'night'
  const wet = sky === 'rain' || sky === 'storm'
  const overcast = wet || sky === 'fog' || sky === 'snow'
  const cloud = night ? '#8089b8' : overcast ? '#eef2f5' : '#fff'
  return {
    colors: overcast ? (night ? ['#222844', '#4a5170'] : ['#93a9bd', '#dbe4ea']) : SKIES[period],
    painters: [
      ...(night && !overcast ? [stars()] : []),
      ...(overcast ? [] : [sunOrMoon(period)]),
      clouds(sky === 'clear' ? FAIR : [...FAIR, ...MORE], cloud),
      ...times(wet ? 1 : 0, () => rain(night ? 'rgba(186,230,253,0.8)' : 'rgba(79,134,198,0.8)')),
      ...(sky === 'snow' ? [snow()] : []),
      ...(sky === 'storm' ? [flash] : []),
      ...(sky === 'fog' ? [fog] : [])
    ]
  }
}

export function Backdrop({ period, sky }: { period: Period; sky: Sky }) {
  const { colors: [top, bottom], painters } = useMemo(() => skyScene(period, sky), [period, sky])
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(${top}, ${bottom})` }}>
      {/* Clouds and sunshine drift slowly so they are drawn sparsely; rain and snow need every beat. */}
      <MotionCanvas painters={painters} slow={sky !== 'rain' && sky !== 'storm' && sky !== 'snow'} />
    </div>
  )
}
