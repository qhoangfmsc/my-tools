/** "Run it by itself when possible": the button under a failed reply, and the list of what is waiting. */
import { Clock, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Popup } from '../../../../core/renderer/components/ui/Popup'
import type { Retry } from '../../shared/types'
import { useAssistant } from '../store'

function whenOf({ nextAt }: Retry): string {
  const at = new Date(nextAt)
  return at.getTime() <= Date.now() ? 'sắp chạy' : `thử lại lúc ${at.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
}

function Actions({ chatId }: { chatId: string }) {
  const { armRetry, cancelRetry } = useAssistant()
  return (
    <span className="flex shrink-0 gap-1">
      <button type="button" className="chip !text-[12px]" onClick={() => void armRetry(chatId)}>Thử ngay</button>
      <button type="button" className="chip !text-[12px] hover:text-rose-600" onClick={() => void cancelRetry(chatId)}>Huỷ</button>
    </span>
  )
}

/** Under a failed reply: nothing runs by itself until this is pressed. */
export function RetryRow({ chatId }: { chatId: string }) {
  const retry = useAssistant((s) => s.retries.find((r) => r.chatId === chatId))
  const armRetry = useAssistant((s) => s.armRetry)
  if (!retry) {
    return (
      <div className="space-y-1">
        <button type="button" className="chip chip-on inline-flex items-center gap-1.5 !text-[12px]" onClick={() => void armRetry(chatId)}>
          <RotateCw size={13} />Tự động chạy khi có thể
        </button>
        <p className="text-[11px] text-neutral-400">Có lượt, có mạng hoặc mở lại máy là Our World tự gửi tiếp.</p>
      </div>
    )
  }
  return (
    <div className="space-y-1.5 rounded-xl bg-mist px-3 py-2 text-[12px]">
      <p className="flex items-center gap-1.5 font-medium"><Clock size={13} className="shrink-0 text-brand" />Sẽ tự chạy khi có thể · {whenOf(retry)}</p>
      {retry.note && <p className="text-neutral-500 select-text">{retry.note}</p>}
      <Actions chatId={chatId} />
    </div>
  )
}

/** A line above the message box while anything waits, in whichever chat; it opens the list. */
export function WaitingRuns() {
  const retries = useAssistant((s) => s.retries)
  const busy = useAssistant((s) => s.busy)
  const chats = useAssistant((s) => s.chats)
  const open = useAssistant((s) => s.open)
  const [shown, setShown] = useState(false)
  const listed = shown && retries.length > 0
  useEffect(() => {
    if (!listed) return
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      setShown(false)
    }
    window.addEventListener('keydown', escape, true)
    return () => window.removeEventListener('keydown', escape, true)
  }, [listed])
  if (!retries.length) return null
  return (
    <>
      <button type="button" onClick={() => setShown(true)}
        className="mx-2 mb-1.5 flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-[12px] font-medium text-neutral-600 hover:text-ink">
        <Clock size={12} className="shrink-0 text-brand" />{retries.length} cuộc đang chờ tự chạy<span className="ml-auto text-brand">Xem</span>
      </button>
      {listed && (
        <Popup title="Đang chờ tự chạy" onClose={() => setShown(false)}>
          <ul className="space-y-2 text-[12px]">
            {retries.map((retry) => (
              <li key={retry.chatId} className="space-y-1.5 rounded-xl bg-mist px-2.5 py-2">
                <button type="button" title="Mở cuộc trò chuyện" className="block w-full cursor-pointer truncate text-left text-[13px] font-semibold"
                  onClick={() => (setShown(false), void open(retry.chatId))}>
                  {chats.find((c) => c.id === retry.chatId)?.title ?? 'Cuộc trò chuyện'}
                </button>
                {busy.includes(retry.chatId) ? <p className="text-neutral-500">Đang chạy</p> : (
                  <>
                    <p className="text-neutral-500">{retry.note ? `${retry.note} · ` : ''}{whenOf(retry)}</p>
                    <Actions chatId={retry.chatId} />
                  </>
                )}
              </li>
            ))}
          </ul>
        </Popup>
      )}
    </>
  )
}
