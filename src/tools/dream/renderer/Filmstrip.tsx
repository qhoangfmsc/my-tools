/**
 * Danh sách khung bên trái, như dải slide: bấm một khung để tới đó. Khung nào đang áp dụng gì thì có một hàng
 * icon riêng dưới trang, không đè lên hình.
 */
import { memo, useEffect, useRef } from 'react'
import { Tooltip } from '../../../core/renderer/components/ui/Tooltip'
import { LAYOUTS, PAGE } from '../shared/layouts'
import type { Page, Role, SoundFile } from '../shared/types'
import { ComicPage } from './ComicPage'
import type { Frame } from './Editor'
import { KIND_COLORS, marksOf } from './marks'

const Still = memo(ComicPage)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const LEGEND = [['Nhạc nền', '#8b6bb8'], ['Tiếng động', KIND_COLORS.sound], ['Hiệu ứng hình', KIND_COLORS.effect], ['Giờ riêng', KIND_COLORS.hold]] as const

export function Filmstrip({ pages, frames, at, choices, files, jump }: {
  pages: { page: Page; cast?: Role[]; key: string }[]; frames: Frame[]; at: number; choices: string[]; files: SoundFile[]; jump: (frame: number) => void
}) {
  const active = useRef<HTMLLIElement>(null)
  const pageAt = frames[at]?.pageAt
  // Phải có ngoặc nhọn: scrollIntoView trả về Promise, React sẽ tưởng là hàm dọn dẹp và làm sập màn.
  useEffect(() => {
    active.current?.scrollIntoView({ block: 'nearest' })
  }, [pageAt])
  const panels = frames.map((f) => f.panel)
  return (
    <nav aria-label="Các khung truyện" className="scroll w-[clamp(170px,19%,230px)] shrink-0 overflow-x-hidden pr-1">
      <p className="sticky top-0 z-10 mb-2 flex flex-wrap gap-x-2 gap-y-0.5 bg-[#12162a] pb-1 text-[10px] text-white/60">
        {LEGEND.map(([name, color]) => <span key={name} className="flex items-center gap-1"><i className="size-2 rounded-full" style={{ background: color }} />{name}</span>)}
      </p>
      <ol className="space-y-3">
        {pages.map(({ page, cast, key }, p) => {
          const mine = frames.flatMap((frame, i) => (frame.pageAt === p ? [{ frame, i, marks: marksOf(panels, choices, i, files) }] : []))
          return (
            <li key={key} ref={p === pageAt ? active : undefined} className="space-y-1">
              <span className={`text-[10px] ${p === pageAt ? 'font-bold text-white' : 'text-white/50'}`}>Trang {p + 1}</span>
              <div className={`relative [content-visibility:auto] [contain-intrinsic-size:auto_220px] ${p === pageAt ? '' : 'opacity-70'}`}>
                <Still id={`s-${key}`} page={page} cast={cast} className="dm-still block w-full rounded-md" />
                {mine.map(({ frame, i }) => {
                  const slot = LAYOUTS[page.layout]?.slots[frame.index] ?? LAYOUTS.mot!.slots[0]!
                  return (
                    <button key={i} type="button" aria-label={`Khung ${i + 1}`} aria-current={i === at} onClick={() => jump(i)}
                      className={`absolute flex cursor-pointer items-start rounded-sm p-0.5 ${i === at ? 'ring-3 ring-brand ring-inset' : 'hover:bg-white/20'}`}
                      style={{ left: percent(slot.x, PAGE.width), top: percent(slot.y, PAGE.height), width: percent(slot.w, PAGE.width), height: percent(slot.h, PAGE.height) }}>
                      <b className={`rounded px-1 text-[10px] leading-[14px] text-white ${i === at ? 'bg-brand' : 'bg-black/65'}`}>{i + 1}</b>
                    </button>
                  )
                })}
              </div>
              {mine.filter((row) => row.marks.length).map(({ i, marks }) => (
                <div key={i} className={`flex items-start gap-1.5 rounded-lg p-1 ${i === at ? 'bg-white/15' : ''}`}>
                  <button type="button" className="mt-1 w-5 shrink-0 cursor-pointer text-[10px] font-bold text-white/70" onClick={() => jump(i)}>{i + 1}</button>
                  <span className="flex flex-wrap gap-1">
                    {marks.map(({ key: mark, icon: Icon, color, title, hint }) => (
                      <Tooltip key={mark} tip={{ title, hint }}>
                        <button type="button" aria-label={`Khung ${i + 1}, ${title}`} onClick={() => jump(i)}
                          className="grid size-6 cursor-pointer place-items-center rounded-full text-ink" style={{ background: color }}>
                          <Icon size={15} strokeWidth={2.4} />
                        </button>
                      </Tooltip>
                    ))}
                  </span>
                </div>
              ))}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
