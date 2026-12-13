import { X } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * A small window floating in the middle of a mini app's screen (the parent frame must be `relative`). Clicking outside or the X button closes it;
 * the Esc key is handled by `escape()` in the tool's module.
 */
export function Popup({ title, onClose, tall, className = 'bg-white', width = 'max-w-[360px]', children }: {
  title: string
  /** Leave out for a window that cannot be dismissed (the app's lock). */
  onClose?: () => void
  /** Keeps a fixed height for a window whose content swaps back and forth, so it does not jump. */
  tall?: boolean
  /** Window background colour. */
  className?: string
  /** Maximum width, for windows that need to be wider than usual. */
  width?: string
  children: ReactNode
}) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-black/35 p-3" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`pop flex max-h-full w-full flex-col overflow-hidden rounded-2xl shadow-xl ${width} ${className} ${tall ? 'h-[500px]' : ''}`}>
        <header className="flex shrink-0 items-center justify-between gap-2 px-3 pt-2">
          <h2>{title}</h2>
          {onClose && (
            <button type="button" autoFocus aria-label="Đóng" onClick={onClose} className="grid size-7 cursor-pointer place-items-center rounded-full text-neutral-500 hover:bg-black/5">
              <X size={16} />
            </button>
          )}
        </header>
        <div className="scroll @container min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-3 pt-2">{children}</div>
      </div>
    </div>
  )
}
