import { X } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Cửa sổ nhỏ nổi giữa màn của mini app (khung cha phải `relative`). Bấm ra ngoài hoặc nút X thì đóng;
 * phím Esc do `escape()` trong module của tool lo.
 */
export function Popup({ title, onClose, tall, className = 'bg-white', width = 'max-w-[360px]', children }: {
  title: string
  onClose: () => void
  /** Giữ chiều cao cố định cho cửa sổ có nội dung đổi qua lại, để nó không nhảy. */
  tall?: boolean
  /** Màu nền của cửa sổ. */
  className?: string
  /** Bề ngang tối đa, cho cửa sổ cần rộng hơn bình thường. */
  width?: string
  children: ReactNode
}) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-black/35 p-3" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`pop flex max-h-full w-full flex-col overflow-hidden rounded-2xl shadow-xl ${width} ${className} ${tall ? 'h-[500px]' : ''}`}>
        <header className="flex shrink-0 items-center justify-between gap-2 px-3 pt-2">
          <h2>{title}</h2>
          <button type="button" autoFocus aria-label="Đóng" onClick={onClose} className="grid size-7 cursor-pointer place-items-center rounded-full text-neutral-500 hover:bg-black/5">
            <X size={16} />
          </button>
        </header>
        <div className="scroll @container min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-3 pt-2">{children}</div>
      </div>
    </div>
  )
}
