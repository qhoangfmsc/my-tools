import { useEffect, useRef } from 'react'
import { animate, type Painter, type View } from './canvas'

/** Tấm canvas chạy các nét vẽ. `painters` và `view` phải giữ nguyên giữa các lần vẽ lại (useMemo hoặc hằng số). */
export function MotionCanvas({ painters, view, slow, className = 'pointer-events-none absolute inset-0 size-full' }: {
  painters: readonly Painter[]; view?: View; slow?: boolean; className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => animate(ref.current!, painters, view, slow), [painters, view, slow])
  return <canvas ref={ref} aria-hidden className={className} />
}
