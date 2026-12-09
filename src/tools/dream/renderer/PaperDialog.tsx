/** Page background colour picker popup: choose a colour, then choose the frame range to apply it to, like background music. */
import { Pipette } from 'lucide-react'
import { DEFAULT_PAPER, paperName, PAPERS } from '../shared/paper'
import { markersOf } from '../shared/ranges'
import type { Dream } from '../shared/types'
import { api } from './api'
import type { Frame } from './Editor'
import { RangeDialog, type PageView } from './RangeDialog'
import { useDream } from './store'

export const savePaper = (dreamId: string, frames: Frame[], choices: string[]) =>
  api.paper(dreamId, markersOf(choices, DEFAULT_PAPER).map(([at, paper]) => {
    const { partId, page, index } = frames[at]!
    return { partId, page, index, paper }
  }))

export function PaperDialog({ dream, pages, frames, choices }: { dream: Dream; pages: PageView[]; frames: Frame[]; choices: string[] }) {
  const { picking, setPicking, change } = useDream()
  if (!picking) return null
  const custom = !PAPERS.some((p) => p.color === picking.value)
  const chip = (on: boolean) => `chip flex items-center gap-1.5 !text-[12px] ${on ? 'chip-on !border-brand' : ''}`
  const dot = 'size-3.5 shrink-0 rounded-full ring-1 ring-black/20'
  return (
    <RangeDialog title="Màu nền" step="Áp dụng cho đoạn nào" hint="kéo hai nút tròn" pages={pages} frames={frames} choices={choices}
      fallback={DEFAULT_PAPER} name={paperName} color={(value) => value} accent="var(--color-brand)" paper={picking.value}
      onApply={(result) => void change(() => savePaper(dream.id, frames, result))}>
      <section className="space-y-1.5">
        <b>1. Chọn màu</b> <span className="text-[11px] text-neutral-500">màu thấy được khi khung chưa hiện và ở khe giữa các khung</span>
        <div className="flex flex-wrap gap-1.5">
          {PAPERS.map(({ color, name }) => (
            <button key={color} type="button" aria-pressed={picking.value === color} className={chip(picking.value === color)} onClick={() => setPicking({ ...picking, value: color })}>
              <i className={dot} style={{ background: color }} />{name}
            </button>
          ))}
          <label className={`${chip(custom)} cursor-pointer border-dashed`}>
            {custom ? <i className={dot} style={{ background: picking.value }} /> : <Pipette size={12} />}Màu khác
            <input type="color" className="sr-only" value={picking.value} onChange={(e) => setPicking({ ...picking, value: e.target.value })} />
          </label>
        </div>
      </section>
    </RangeDialog>
  )
}
