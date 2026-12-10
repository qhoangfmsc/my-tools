import { X } from 'lucide-react'
import appIcon from '../assets/app-icon.png'
import { useNotices } from './notices'

/**
 * The notices sliding down from the top (at most two; the older one sits above and leaves first).
 * Place it once per page; `className` positions it (the app and the web page differ).
 */
export function NoticeStack({ className = '' }: { className?: string }) {
  const { shown, close } = useNotices()
  if (shown.length === 0) return null
  return (
    <div className={`pointer-events-none z-50 flex flex-col gap-1.5 ${className}`} role="status" aria-live="polite">
      {shown.map((notice) => (
        <div key={notice.id} className="notice-drop pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-black/5 bg-white/95 py-2 pr-1.5 pl-2.5 text-left shadow-[0_8px_24px_rgb(0_0_0/0.14)] backdrop-blur">
          <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left" onClick={() => (close(notice.id), notice.open?.())}>
            <img src={appIcon} alt="" width={32} height={32} className="size-8 shrink-0" />
            <span className="min-w-0">
              <b className="block truncate text-[13px] text-ink">{notice.title}</b>
              <span className="line-clamp-2 text-[13px] break-words text-neutral-600">{notice.body}</span>
            </span>
          </button>
          <button type="button" aria-label="Đóng thông báo" className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-neutral-400 hover:bg-black/5 hover:text-ink" onClick={() => close(notice.id)}><X size={14} /></button>
        </div>
      ))}
    </div>
  )
}
