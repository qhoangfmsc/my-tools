import { Minus, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AUTO_REPLY_DELAY, clampDelay } from '../../../shared/auto-reply'
import { AutoOff, AutoOn } from '../../../../../core/renderer/components/ui/AutoIcon'
import { IconButton } from '../../../../../core/renderer/components/ui/IconButton'
import { useVoice } from '../../store'

const show = (seconds: number) => String(seconds).replace('.', ',')

/** When on, clicking turns it off. When off, clicking opens a panel to choose the seconds; it turns on only after confirming. */
export function AutoReplyButton() {
  const { settings, updateSettings } = useVoice()
  const [draft, setDraft] = useState<string | null>(null)
  const host = useRef<HTMLDivElement>(null)
  const open = draft !== null
  const on = settings.autoReply

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !host.current?.contains(e.target as Node)) {
        e.stopPropagation()
        setDraft(null)
      }
    }
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', close, true)
    return () => {
      window.removeEventListener('pointerdown', close, true)
      window.removeEventListener('keydown', close, true)
    }
  }, [open])

  const value = clampDelay(draft ?? '', settings.autoReplyDelay)
  const nudge = (by: number) => setDraft(show(clampDelay(value + by, value)))
  const confirm = () => {
    setDraft(null)
    void updateSettings({ autoReply: true, autoReplyDelay: value })
  }
  const toggle = () => {
    if (on) void updateSettings({ autoReply: false })
    else setDraft(open ? null : show(settings.autoReplyDelay))
  }

  return (
    <div ref={host} className="no-drag relative flex">
      <IconButton icon={on ? AutoOn : AutoOff} size={17} className="ib-tool" toggle={on} onClick={toggle}
        tip={open ? undefined : on
          ? { title: `Tự động gợi ý: bật (${show(settings.autoReplyDelay)} giây)`, hint: 'Bấm để tắt. Muốn đổi số giây thì tắt rồi bật lại.' }
          : { title: 'Tự động gợi ý: tắt', hint: 'Bấm để chọn số giây rồi bật' }}
        label="Tự động gợi ý" />
      {open && (
        <div role="dialog" aria-label="Cấu hình tự động gợi ý"
          className="absolute bottom-full left-1/2 z-50 mb-3 w-56 -translate-x-1/2 rounded-[22px] border border-black/5 bg-white p-3 shadow-[0_12px_32px_rgb(0_0_0/0.18)]">
          <p className="text-[13px] font-semibold">Tự động gợi ý</p>
          <p className="text-[11px] text-neutral-500">Khi đang ghi, ngừng nói bao lâu thì gợi ý?</p>
          <div className="mt-2.5 flex items-center justify-between rounded-full bg-mist p-1">
            <IconButton icon={Minus} size={14} className="ib-mini" label="Bớt thời gian" disabled={value <= AUTO_REPLY_DELAY.min} onClick={() => nudge(-AUTO_REPLY_DELAY.step)} />
            <label className="flex items-baseline gap-1 text-[12px] text-neutral-500">
              <input autoFocus inputMode="decimal" aria-label="Số giây" className="w-10 bg-transparent text-right text-[18px] font-semibold text-ink outline-none"
                value={draft} onChange={(e) => setDraft(e.target.value.replace(/[^\d.,]/g, ''))} onFocus={(e) => e.target.select()}
                onBlur={() => setDraft((d) => (d === null ? d : show(value)))}
                onKeyDown={(e) => e.key === 'Enter' && confirm()} />
              giây
            </label>
            <IconButton icon={Plus} size={14} className="ib-mini" label="Thêm thời gian" disabled={value >= AUTO_REPLY_DELAY.max} onClick={() => nudge(AUTO_REPLY_DELAY.step)} />
          </div>
          <p className="mt-1 text-center text-[10px] text-neutral-400">Từ {AUTO_REPLY_DELAY.min} đến {AUTO_REPLY_DELAY.max} giây</p>
          <div className="mt-2.5 flex gap-1.5">
            <button type="button" className="flex-1 cursor-pointer rounded-full bg-mist py-1.5 text-[12px] font-medium" onClick={() => setDraft(null)}>Hủy</button>
            <button type="button" className="flex-1 cursor-pointer rounded-full bg-brand text-white py-1.5 text-[12px] font-semibold" onClick={confirm}>Bật</button>
          </div>
        </div>
      )}
    </div>
  )
}
