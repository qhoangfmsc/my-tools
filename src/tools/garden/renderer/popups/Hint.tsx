/** "Tỉ lệ … (?)": rê chuột hoặc bấm là hiện bảng nhỏ nổi ngay tại đó, không xô đẩy nội dung. */
import { useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const WIDTH = 232

export function Hint({ label, children }: { label: string; children: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null)
  const [at, setAt] = useState<{ left: number; top?: number; bottom?: number } | null>(null)
  const show = () => {
    const box = button.current!.getBoundingClientRect()
    const left = Math.max(8, Math.min(window.innerWidth - WIDTH - 8, box.left + box.width / 2 - WIDTH / 2))
    // Nút ở nửa dưới màn hình thì bảng mở lên trên.
    setAt(box.top > window.innerHeight / 2 ? { left, bottom: window.innerHeight - box.top + 6 } : { left, top: box.bottom + 6 })
  }
  const hide = () => setAt(null)
  return (
    <>
      <button ref={button} type="button" aria-expanded={!!at} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={show}
        className="inline-flex cursor-help items-center gap-1 text-[11px] text-neutral-500">
        {label}
        <span aria-hidden className="grid size-4 place-items-center rounded-full border border-current text-[10px] font-bold">?</span>
      </button>
      {at && createPortal(
        <div role="tooltip" style={{ ...at, width: WIDTH }} className="pointer-events-none fixed z-50 rounded-xl border border-black/10 bg-white p-2.5 text-[11px] text-neutral-700 shadow-lg">
          {children}
        </div>,
        document.body
      )}
    </>
  )
}
