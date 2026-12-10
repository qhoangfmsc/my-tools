import { ArrowDown } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Distance from the bottom (px) still counted as "reading the newest messages". */
const NEAR_BOTTOM = 160

/**
 * Scrolling message area shared by the app and the web chat. Opens at the newest message; near the bottom it follows new
 * messages (and always follows one the viewer just sent); while reading older messages it stays still and shows a round
 * down-arrow button that jumps back to the newest message. `onAway` reports whether the reader has left the newest message.
 */
export function ChatScroll({ count, lastMine, onAway, className = '', children }: { count: number; lastMine: boolean; onAway?: (away: boolean) => void; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [away, setAway] = useState(false)
  const distance = () => {
    const el = box.current
    return el ? el.scrollHeight - el.scrollTop - el.clientHeight : 0
  }
  const toEnd = (smooth: boolean) => box.current?.scrollTo({ top: box.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  // Distance from the bottom before the latest render: a new message only pulls the view down if the reader was already there.
  // Runs before painting, so the first frame (count changes from nothing) already shows the newest message.
  const before = useRef(0)
  useLayoutEffect(() => {
    const el = box.current
    if (el && (lastMine || before.current < NEAR_BOTTOM)) el.scrollTop = el.scrollHeight
  }, [count, lastMine])
  useEffect(() => {
    before.current = distance()
  })
  useEffect(() => onAway?.(away), [away, onAway])
  return (
    <div className={`relative flex min-h-0 flex-1 flex-col ${className}`}>
      <div ref={box} className="scroll flex min-h-0 flex-1 flex-col overflow-y-auto" onScroll={() => {
        before.current = distance()
        setAway(before.current > NEAR_BOTTOM)
      }}>
        {children}
      </div>
      {away && (
        <button type="button" aria-label="Tới tin nhắn mới nhất" title="Tới tin nhắn mới nhất" onClick={() => toEnd(true)}
          className="absolute right-3 bottom-3 z-10 grid size-10 cursor-pointer place-items-center rounded-full bg-white text-brand shadow-[0_4px_14px_rgb(0_0_0/0.15)] transition active:scale-95">
          <ArrowDown size={20} />
        </button>
      )}
    </div>
  )
}
