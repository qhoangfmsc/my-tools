import { ImagePlus, Play, RefreshCw, Square, Wand2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Action } from '../../../core/renderer/components/ui/Action'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { reportError } from '../../../core/renderer/store'
import { LIMITS, type Dream, type DreamImage, type Part } from '../shared/types'
import { api } from './api'
import { ComicPage } from './ComicPage'
import { useDream } from './store'

const tokens = (n: number) => (n < 1000 ? String(n) : `${(n / 1000).toFixed(1)}k`)

function Thumb({ dreamId, partId, image }: { dreamId: string; partId: string; image: DreamImage }) {
  const change = useDream((s) => s.change)
  const [source, setSource] = useState('')
  const [note, setNote] = useState(image.note)
  useEffect(() => {
    api.images.read(image.id).then((data) => setSource(`data:image/jpeg;base64,${data}`), reportError)
  }, [image.id])
  return (
    <figure className="w-36 space-y-1">
      <div className="relative h-24 overflow-hidden rounded-xl bg-mist">
        {source && <img src={source} alt={note || 'Ảnh tham chiếu'} className="size-full object-cover" />}
        <button type="button" aria-label="Bỏ ảnh" className="absolute top-1 right-1 grid size-5 cursor-pointer place-items-center rounded-full bg-black/55 text-white"
          onClick={() => void change(() => api.images.remove(dreamId, partId, image.id))}><X size={12} /></button>
      </div>
      <input aria-label="Ảnh này là gì" className="field w-full !rounded-lg !px-2 !py-1 text-[11px]" placeholder="Ảnh này là gì?" maxLength={LIMITS.note}
        value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => void change(() => api.images.note(dreamId, partId, image.id, note))} />
    </figure>
  )
}

/** Một phần của giấc mơ: lời kể, ảnh tham chiếu và các trang truyện đã vẽ từ đó. */
export function PartCard({ dream, part, index }: { dream: Dream; part: Part; index: number }) {
  const { drawing, change, addImages, draw, cancel, read } = useDream()
  const [text, setText] = useState(part.text)
  const [fix, setFix] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const saved = useRef(part.text)
  const latest = useRef(text)
  latest.current = text
  const mine = drawing?.partId === part.id

  const save = async () => {
    if (latest.current === saved.current) return
    saved.current = latest.current
    await change(() => api.parts.setText(dream.id, part.id, latest.current))
  }
  // Tự lưu khi ngừng gõ, và lưu nốt khi rời màn.
  useEffect(() => {
    const timer = setTimeout(() => void save(), 600)
    return () => clearTimeout(timer)
  }, [text])
  useEffect(() => () => void (latest.current !== saved.current && save()), [])

  const start = async (request: string) => {
    await save()
    if (await draw(dream.id, part.id, request)) setFix('')
  }

  return (
    <section className="panel" onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        void addImages(dream.id, part.id, [...e.dataTransfer.files])
      }}>
      <div className="flex items-center justify-between">
        <h2>Phần {index + 1}</h2>
        <span className="flex items-center gap-2">
          {part.pages.length > 0 && <IconButton icon={Play} size={14} className="ib-mini" align="right" tip={{ title: `Xem từ phần ${index + 1}` }} onClick={() => read(part.id)} />}
          {dream.parts.length > 1 && !mine && <Delete compact label="Xóa phần này" onConfirm={() => void change(() => api.parts.remove(dream.id, part.id))} />}
        </span>
      </div>
      <textarea aria-label={`Lời kể phần ${index + 1}`} className="field scroll w-full resize-y select-text" rows={5} maxLength={LIMITS.text}
        placeholder="Kể càng chi tiết hình càng giống: đang ở đâu, thấy gì, màu gì, ai ở đó, trông ra sao, nói gì…"
        value={text} onChange={(e) => setText(e.target.value)} onBlur={() => void save()}
        onPaste={(e) => {
          const files = [...e.clipboardData.files]
          if (files.length) void addImages(dream.id, part.id, files)
        }} />
      <div className="flex flex-wrap gap-2">
        {part.images.map((image) => <Thumb key={image.id} dreamId={dream.id} partId={part.id} image={image} />)}
        {part.images.length < LIMITS.images && (
          <button type="button" className="flex h-24 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-black/20 text-[11px] text-neutral-500 hover:text-brand" onClick={() => picker.current?.click()}>
            <ImagePlus size={18} />Thêm ảnh<span className="text-[10px]">hoặc kéo, dán vào</span>
          </button>
        )}
        <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => {
          void addImages(dream.id, part.id, [...(e.target.files ?? [])])
          e.target.value = ''
        }} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {mine ? (
          <>
            <Action busy onClick={() => {}}>{drawing.panels ? `Đang vẽ khung ${drawing.panels}…` : 'Đang nghĩ cách dựng…'}</Action>
            <button type="button" className="btn btn-soft" onClick={cancel}><Square size={13} />Dừng</button>
          </>
        ) : !part.pages.length ? (
          <Action icon={Wand2} disabled={!!drawing || !text.trim()} onClick={() => void start('')}>Vẽ thành truyện</Action>
        ) : (
          <>
            <input aria-label="Muốn sửa gì" className="field min-w-40 flex-1 !py-1.5 text-[12px]" placeholder="Chưa giống chỗ nào? Ví dụ: trời tối hơn, con cá màu tím" maxLength={LIMITS.fix} value={fix} onChange={(e) => setFix(e.target.value)} />
            <Action soft icon={RefreshCw} disabled={!!drawing} onClick={() => void start(fix)}>Vẽ lại</Action>
          </>
        )}
      </div>
      {part.stale && !mine && <p className="text-[11px] text-amber-700">Lời kể hoặc ảnh đã đổi sau lần vẽ này. Bấm “Vẽ lại” để cập nhật.</p>}
      {part.cost && (
        <p className="text-[11px] text-neutral-500">
          Lần vẽ này: {tokens(part.cost.input)} token đọc, {tokens(part.cost.output)} token viết
          {part.cost.session != null && ` · khoảng ${part.cost.session < 1 ? 'dưới 1' : part.cost.session}% phiên 5 giờ`}
        </p>
      )}
      {part.pages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {part.pages.map((page, i) => (
            <button key={i} type="button" aria-label={`Xem trang ${i + 1} của phần ${index + 1}`} title="Xem truyện từ trang này"
              className="cursor-pointer rounded-lg transition hover:-translate-y-0.5 hover:shadow-lg" onClick={() => read(part.id, i)}>
              <ComicPage id={`t-${part.id}-${i}`} page={page} cast={part.looks} className="dm-still w-44 rounded-lg shadow" />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
