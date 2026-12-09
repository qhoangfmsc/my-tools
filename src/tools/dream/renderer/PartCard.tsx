import { Check, Play, RefreshCw, Square, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { Action } from '../../../core/renderer/components/ui/Action'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { LAYOUTS, PAGE } from '../shared/layouts'
import { pagePapers } from '../shared/paper'
import { LIMITS, type Dream, type Part } from '../shared/types'
import { api } from './api'
import { ComicPage } from './ComicPage'
import { Photos } from './Photos'
import { useDream } from './store'
import { TagPeople } from './TagPeople'
import { useSavedText } from './useSavedText'

const percent = (value: number, of: number) => `${(value / of) * 100}%`
const tokens = (n: number) => (n < 1000 ? String(n) : `${(n / 1000).toFixed(1)}k`)

/** One part of the dream: the narration, reference photos and the story pages drawn from them. */
export function PartCard({ dream, part, index }: { dream: Dream; part: Part; index: number }) {
  const { drawing, change, addImages, draw, cancel, read } = useDream()
  const [text, setText, save] = useSavedText(part.text, (value) => change(() => api.parts.setText(dream.id, part.id, value)))
  const [fix, setFix] = useState('')
  // null redraws the whole part; an array means frames are being picked one by one, each entry "page-cell".
  const [chosen, setChosen] = useState<string[] | null>(null)
  const mine = drawing?.partId === part.id
  // The background colour can carry over from the previous part, so it is computed across the whole story.
  const papers = pagePapers(dream.parts.flatMap((p) => p.pages))
  const before = dream.parts.slice(0, index).reduce((n, p) => n + p.pages.length, 0)
  const toggle = (key: string) => setChosen((list) => (list?.includes(key) ? list.filter((k) => k !== key) : [...(list ?? []), key]))

  const start = async (request: string) => {
    await save()
    const frames = (chosen ?? []).map((key) => {
      const [page, at] = key.split('-').map(Number)
      return { page: page!, index: at! }
    })
    if (await draw(dream.id, part.id, request, frames)) {
      setFix('')
      setChosen(null)
    }
  }

  const progress = mine && (
    <>
      <Action busy onClick={() => {}}>{drawing.panels ? `Đang vẽ khung ${drawing.panels}…` : 'Đang nghĩ cách dựng…'}</Action>
      <button type="button" className="btn btn-soft" onClick={cancel}><Square size={13} />Dừng</button>
    </>
  )

  return (
    <section className="panel" onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        void addImages(dream.id, part.id, [...e.dataTransfer.files])
      }}>
      <div className="flex items-center gap-2">
        <h2 className="!pt-0">Phần {index + 1}</h2>
        {part.cost && (
          <span className="mr-auto min-w-0 truncate text-[11px] text-neutral-400">
            {tokens(part.cost.input)} token đọc · {tokens(part.cost.output)} viết
            {part.cost.session != null && ` · ~${part.cost.session < 1 ? 'dưới 1' : part.cost.session}% phiên 5 giờ`}
          </span>
        )}
        <span className="ml-auto flex items-center gap-2">
          {part.pages.length > 0 && <IconButton icon={Play} size={14} className="ib-mini" align="right" tip={{ title: `Xem từ phần ${index + 1}` }} onClick={() => read(part.id)} />}
          {dream.parts.length > 1 && !mine && <Delete compact label="Xóa phần này" onConfirm={() => void change(() => api.parts.remove(dream.id, part.id))} />}
        </span>
      </div>
      {/* The telling, characters and photos share one frame: that is everything the artist receives. */}
      <div className="rounded-2xl border border-black/10 bg-white focus-within:border-brand/60">
        <textarea aria-label={`Lời kể phần ${index + 1}`} className="scroll block w-full resize-y bg-transparent px-3 py-2 outline-none select-text" rows={4} maxLength={LIMITS.text}
          placeholder="Kể càng chi tiết hình càng giống: đang ở đâu, thấy gì, màu gì, ai ở đó, trông ra sao, nói gì…"
          value={text} onChange={(e) => setText(e.target.value)} onBlur={() => void save()}
          onPaste={(e) => {
            const files = [...e.clipboardData.files]
            if (files.length) void addImages(dream.id, part.id, files)
          }} />
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-black/5 p-1.5">
          <TagPeople dreamId={dream.id} part={part} />
          <span className="h-5 w-px bg-black/10" />
          <Photos dreamId={dream.id} part={part} />
          {!part.pages.length && (
            <span className="ml-auto flex items-center gap-2">
              {mine ? progress : <Action icon={Wand2} disabled={!!drawing || !text.trim()} onClick={() => void start('')}>Vẽ thành truyện</Action>}
            </span>
          )}
        </div>
      </div>
      {part.pages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {part.pages.map((page, i) => {
            const comic = <ComicPage id={`t-${part.id}-${i}`} page={page} cast={part.looks} paper={papers[before + i]} className="dm-still block w-44 rounded-lg shadow" />
            if (!chosen) {
              return (
                <button key={i} type="button" aria-label={`Xem trang ${i + 1} của phần ${index + 1}`} title="Xem truyện từ trang này"
                  className="cursor-pointer rounded-lg transition hover:-translate-y-0.5 hover:shadow-lg" onClick={() => read(part.id, i)}>{comic}</button>
              )
            }
            return (
              <div key={i} className="relative">
                {comic}
                {page.panels.map((_, k) => {
                  const slot = LAYOUTS[page.layout]?.slots[k] ?? LAYOUTS.one!.slots[0]!
                  const on = chosen.includes(`${i}-${k}`)
                  return (
                    <button key={k} type="button" aria-label={`Chọn khung ${k + 1} của trang ${i + 1}`} aria-pressed={on} disabled={mine} onClick={() => toggle(`${i}-${k}`)}
                      className={`absolute flex cursor-pointer items-start justify-end rounded-sm p-1 ${on ? 'bg-brand/25 ring-3 ring-brand ring-inset' : 'hover:bg-brand/15'}`}
                      style={{ left: percent(slot.x, PAGE.width), top: percent(slot.y, PAGE.height), width: percent(slot.w, PAGE.width), height: percent(slot.h, PAGE.height) }}>
                      <i className={`grid size-5 place-items-center rounded-full border-2 border-white shadow ${on ? 'bg-brand text-white' : 'bg-black/35'}`}>{on && <Check size={12} strokeWidth={3} />}</i>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}
      {part.pages.length > 0 && (
        <div className="space-y-1.5">
          {part.stale && !mine && <p className="text-[11px] text-amber-700">Lời kể, ảnh hoặc nhân vật đã đổi sau lần vẽ này. Vẽ lại cả phần để cập nhật.</p>}
          <div className="rounded-2xl border border-black/10 bg-white focus-within:border-brand/60">
            <textarea aria-label="Muốn sửa gì" rows={1} className="scroll block w-full resize-none bg-transparent px-3 py-2 text-[12px] outline-none select-text [field-sizing:content] max-h-24"
              placeholder="Chưa giống chỗ nào? Ví dụ: trời tối hơn, con cá màu tím" maxLength={LIMITS.fix} value={fix} onChange={(e) => setFix(e.target.value)} />
            <div className="flex flex-wrap items-center gap-2 border-t border-black/5 p-1.5">
              <span className="text-[11px] text-neutral-500">Sửa</span>
              <span role="group" aria-label="Phạm vi vẽ lại" className="flex gap-0.5 rounded-full bg-mist p-0.5">
                {([['Cả phần', false], ['Vài khung', true]] as const).map(([label, some]) => (
                  <button key={label} type="button" aria-pressed={!!chosen === some} disabled={mine} onClick={() => !!chosen !== some && setChosen(some ? [] : null)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium ${!!chosen === some ? 'bg-white text-brand shadow-sm' : 'text-neutral-500 hover:text-ink'}`}>{label}</button>
                ))}
              </span>
              {chosen && !mine && <span className="text-[11px] text-neutral-500">{chosen.length ? `Đã chọn ${chosen.length} khung` : 'Bấm vào khung cần sửa ở trên'}</span>}
              <span className="ml-auto flex items-center gap-2">
                {mine ? progress : <Action soft icon={RefreshCw} disabled={!!drawing || chosen?.length === 0} onClick={() => void start(fix)}>Vẽ lại</Action>}
              </span>
            </div>
          </div>
          {chosen && <p className="text-[11px] text-neutral-500">Các khung khác giữ nguyên, nhân vật giữ ngoại hình cũ (muốn đổi ngoại hình thì vẽ lại cả phần).</p>}
        </div>
      )}
    </section>
  )
}
