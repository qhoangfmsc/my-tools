import { Maximize, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { APP_LOCK, isLocked } from '../../../shared/lock'
import { useCore } from '../../store'
import { pan, zoomAt, type View } from './zoom'

const FIT: View = { scale: 1, x: 0, y: 0 }
/** What one press of a button or key zooms by. */
const STEP = 1.5
/** What a double click zooms to from the fitted picture. */
const CLOSE_UP = 3

/**
 * A picture over the whole window: wheel or pinch zooms toward the pointer, dragging moves it, a double click toggles close up.
 * Esc, the X button and a click beside the picture close it.
 */
export function ImageViewer({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const [view, setView] = useState(FIT)
  const stage = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLImageElement>(null)
  /** Where the drag is, and whether it moved (a drag that ends beside the picture must not close). */
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  // The viewer lives outside the app's frame, so the app's lock would not hide it.
  const locked = useCore((s) => isLocked(s.lock, APP_LOCK))
  useEffect(() => {
    if (locked) onClose()
  }, [locked])

  const sizes = () => ({
    stage: { width: stage.current!.clientWidth, height: stage.current!.clientHeight },
    picture: { width: picture.current!.clientWidth, height: picture.current!.clientHeight }
  })
  /** Zooms keeping the screen point `at` still; without one, the middle. */
  const zoom = (factor: number, at?: { clientX: number; clientY: number }) => {
    const box = stage.current!.getBoundingClientRect()
    const point = at ? { x: at.clientX - box.left - box.width / 2, y: at.clientY - box.top - box.height / 2 } : { x: 0, y: 0 }
    setView((v) => zoomAt(v, factor, point, sizes()))
  }

  useEffect(() => {
    // React's wheel listener is passive, so the page behind could not be kept from scrolling.
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      // A pinch arrives as a wheel event with ctrlKey and much smaller numbers.
      zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e)
    }
    const host = stage.current!
    host.addEventListener('wheel', wheel, { passive: false })
    return () => host.removeEventListener('wheel', wheel)
  }, [])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === '+' || e.key === '=') zoom(STEP)
      else if (e.key === '-') zoom(1 / STEP)
      else if (e.key === '0') setView(FIT)
      else return
      // The app behind must not also act on it (Esc would go back or hide the window).
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [onClose])

  const down = (e: ReactPointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: ReactPointerEvent) => {
    const from = drag.current
    if (!from || !e.buttons) return
    const dx = e.clientX - from.x
    const dy = e.clientY - from.y
    if (!from.moved && Math.hypot(dx, dy) < 4) return
    drag.current = { x: e.clientX, y: e.clientY, moved: true }
    setView((v) => pan(v, dx, dy, sizes()))
  }
  const up = (e: ReactPointerEvent) => {
    const moved = drag.current?.moved
    drag.current = null
    // With the pointer captured the target is the stage, so the picture's box is checked instead.
    const box = picture.current!.getBoundingClientRect()
    const beside = e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom
    if (!moved && beside) onClose()
  }

  const control = 'grid size-8 cursor-pointer place-items-center rounded-full text-white hover:bg-white/20 disabled:cursor-default disabled:opacity-40'
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={alt} className="no-drag fixed inset-0 z-[100] flex flex-col bg-black/90">
      <div ref={stage} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (drag.current = null)}
        onDoubleClick={(e) => (view.scale > 1 ? setView(FIT) : zoom(CLOSE_UP, e))}
        className={`grid min-h-0 flex-1 touch-none grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden p-3 select-none ${view.scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}>
        <img ref={picture} src={src} alt={alt} draggable={false} className="max-h-full min-h-0 max-w-full min-w-0 object-contain"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }} />
      </div>
      <div className="flex shrink-0 items-center justify-center gap-1 pt-1 pb-3">
        <button type="button" aria-label="Thu nhỏ" title="Thu nhỏ (−)" className={control} disabled={view.scale <= 1} onClick={() => zoom(1 / STEP)}><ZoomOut size={17} /></button>
        <span className="w-14 text-center text-[12px] font-medium text-white tabular-nums">{Math.round(view.scale * 100)}%</span>
        <button type="button" aria-label="Phóng to" title="Phóng to (+)" className={control} onClick={() => zoom(STEP)}><ZoomIn size={17} /></button>
        <button type="button" aria-label="Vừa khung" title="Vừa khung (0)" className={control} disabled={view.scale <= 1} onClick={() => setView(FIT)}><Maximize size={15} /></button>
        <button type="button" aria-label="Đóng ảnh" title="Đóng (Esc)" autoFocus className={`${control} ml-3 bg-white/15`} onClick={onClose}><X size={17} /></button>
      </div>
    </div>,
    document.body
  )
}
