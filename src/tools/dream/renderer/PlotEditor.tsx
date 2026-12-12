/** Writing the whole plot in one long text (or letting Claude write it), then letting Claude split it into parts. */
import { Sparkles, Square, Undo2, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { Action } from '../../../core/renderer/components/ui/Action'
import { LIMITS, type Dream } from '../shared/types'
import { api } from './api'
import { INVENTING, SPLITTING, useDream } from './store'
import { useSavedText } from './useSavedText'

export function PlotEditor({ dream }: { dream: Dream }) {
  const { drawing, change, split, invent, cancel } = useDream()
  const [plot, setPlot, save] = useSavedText(dream.plot ?? '', (value) => change(() => api.dreams.plot(dream.id, value)))
  // Splitting replaces the parts already written, so the first click only asks for confirmation.
  const [confirming, setConfirming] = useState(false)
  // The text before Claude wrote the plot, so it can be put back; cleared once the user types.
  const [undo, setUndo] = useState<string | null>(null)
  const busy = drawing?.partId === SPLITTING ? 'Đang chia thành từng phần…' : drawing?.partId === INVENTING ? 'Claude đang viết truyện…' : null
  const written = dream.parts.some((p) => p.text.trim() || p.pages.length)
  const run = async () => {
    if (written && !confirming) return setConfirming(true)
    setConfirming(false)
    await save()
    await split(dream.id)
  }
  const write = async () => {
    setConfirming(false)
    await save()
    const before = plot
    const next = await invent(dream.id)
    if (next === null) return
    setPlot(next)
    setUndo(before)
  }
  return (
    <section className="panel">
      <div className="rounded-2xl border border-black/10 bg-white focus-within:border-brand/60">
        <textarea aria-label="Cốt truyện" className="scroll block min-h-[50vh] w-full resize-y bg-transparent px-3 py-2 leading-relaxed outline-none select-text" maxLength={LIMITS.plot}
          placeholder="Viết cả giấc mơ từ đầu tới cuối: chuyện gì xảy ra, ở đâu, có ai… Hoặc ghi vài ý rồi bấm “Tạo truyện AI” để Claude viết giúp. Xong bấm “Chuyển thành section”, Claude sẽ chia thành từng phần để vẽ."
          value={plot} readOnly={!!busy} onChange={(e) => (setPlot(e.target.value), setConfirming(false), setUndo(null))} onBlur={() => void save()} />
        <div className="flex flex-wrap items-center gap-2 border-t border-black/5 p-1.5">
          <span className="text-[11px] text-neutral-400">{plot.length.toLocaleString('vi-VN')} ký tự</span>
          {undo !== null && !busy && (
            <button type="button" className="flex cursor-pointer items-center gap-1 text-[11px] text-brand underline" onClick={() => (setPlot(undo), setUndo(null))}>
              <Undo2 size={12} />Hoàn tác, lấy lại chữ cũ
            </button>
          )}
          <span className="ml-auto flex items-center gap-2">
            {busy ? (
              <>
                <Action busy onClick={() => {}}>{busy}</Action>
                <button type="button" className="btn btn-soft" onClick={cancel}><Square size={13} />Dừng</button>
              </>
            ) : (
              <>
                <span title={plot.trim() ? 'Claude viết thành truyện hoàn chỉnh từ chữ đang có trong ô' : 'Claude tự nghĩ ra một giấc mơ'}>
                  <Action soft icon={Sparkles} disabled={!!drawing} onClick={() => void write()}>Tạo truyện AI</Action>
                </span>
                <Action icon={Wand2} disabled={!!drawing || !plot.trim()} onClick={() => void run()}>{confirming ? 'Bấm lần nữa để chuyển' : 'Chuyển thành section'}</Action>
              </>
            )}
          </span>
        </div>
      </div>
      {confirming && <p className="text-[11px] text-amber-700">Các phần đang có (cả hình đã vẽ) sẽ được thay bằng các phần mới viết từ cốt truyện.</p>}
      {!confirming && !busy && <p className="text-[11px] text-neutral-500">Xong sẽ tự về chế độ “Từng phần” để xem, sửa lời kể rồi bấm “Vẽ từng phần”.</p>}
    </section>
  )
}
