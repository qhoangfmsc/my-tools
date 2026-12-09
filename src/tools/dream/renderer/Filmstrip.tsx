/**
 * The frame list on the left, like a slide strip: click a frame to go there. A frame that has something applied gets its own row of
 * icons below the page, not over the picture.
 */
import { memo, useEffect, useRef } from 'react'
import { Tooltip } from '../../../core/renderer/components/ui/Tooltip'
import { LAYOUTS, PAGE } from '../shared/layouts'
import { pagePapers } from '../shared/paper'
import type { Page, Role, SoundFile } from '../shared/types'
import { ComicPage } from './ComicPage'
import type { Frame } from './Editor'
import { KINDS, marksOf } from './marks'

const Still = memo(ComicPage)
const percent = (value: number, of: number) => `${(value / of) * 100}%`

export function Filmstrip({ pages, frames, at, choices, files, jump }: {
  pages: { page: Page; cast?: Role[]; key: string }[]; frames: Frame[]; at: number; choices: string[]; files: SoundFile[]; jump: (frame: number) => void
}) {
  const active = useRef<HTMLLIElement>(null)
  const pageAt = frames[at]?.pageAt
  // Braces are required: scrollIntoView returns a Promise, React would take it for a cleanup function and crash the screen.
  useEffect(() => {
    active.current?.scrollIntoView({ block: 'nearest' })
  }, [pageAt])
  const panels = frames.map((f) => f.panel)
  const papers = pagePapers(pages.map((p) => p.page))
  return (
    <nav aria-label="Các khung truyện" className="scroll w-[clamp(170px,19%,230px)] shrink-0 overflow-x-hidden pr-1">
      {/* Legend: the same icons and colours as in the list. */}
      <ul className="sticky top-0 z-10 mb-2 space-y-1 bg-[#12162a] pb-1.5 text-[11px] text-white/70">
        {Object.values(KINDS).map(({ icon: Icon, color, name }) => (
          <li key={name} className="flex items-center gap-1.5">
            <i className="grid size-4 place-items-center rounded-full text-ink" style={{ background: color }}><Icon size={10} strokeWidth={2.6} /></i>{name}
          </li>
        ))}
      </ul>
      <ol className="space-y-3">
        {pages.map(({ page, cast, key }, p) => {
          const mine = frames.flatMap((frame, i) => (frame.pageAt === p ? [{ frame, i, marks: marksOf(panels, choices, i, files) }] : []))
          return (
            <li key={key} ref={p === pageAt ? active : undefined} className="space-y-1">
              <span className={`text-[10px] ${p === pageAt ? 'font-bold text-white' : 'text-white/50'}`}>Trang {p + 1}</span>
              <div className={`relative [content-visibility:auto] [contain-intrinsic-size:auto_220px] ${p === pageAt ? '' : 'opacity-70'}`}>
                <Still id={`s-${key}`} page={page} cast={cast} paper={papers[p]} className="dm-still block w-full rounded-md" />
                {mine.map(({ frame, i }) => {
                  const slot = LAYOUTS[page.layout]?.slots[frame.index] ?? LAYOUTS.one!.slots[0]!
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
                    {marks.map(({ kind, title, hint, count = 1 }) => {
                      const { icon: Icon, color } = KINDS[kind]
                      return (
                        <Tooltip key={kind} tip={{ title, hint }}>
                          <button type="button" aria-label={`Khung ${i + 1}, ${title}`} onClick={() => jump(i)}
                            className="flex h-6 min-w-6 cursor-pointer items-center justify-center gap-0.5 rounded-full px-1 text-ink" style={{ background: color }}>
                            <Icon size={15} strokeWidth={2.4} />{count > 1 && <b className="text-[11px]">{count}</b>}
                          </button>
                        </Tooltip>
                      )
                    })}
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
