/** The shared part of the background-music and background-colour popups: drag both ends to choose a frame range, preview the result then apply. */
import type { CSSProperties, ReactNode } from 'react'
import { Popup } from '../../../core/renderer/components/ui/Popup'
import { LAYOUTS } from '../shared/layouts'
import { applyRange, segments } from '../shared/ranges'
import type { Page, Role } from '../shared/types'
import { ComicPage } from './ComicPage'
import type { Frame } from './Editor'
import { useDream } from './store'

export type PageView = { page: Page; cast?: Role[]; key: string }

/** Name and colour of a choice, to draw the timeline bar. */
export interface Legend { name: (value: string) => string; color: (value: string) => string }

/** The bar for the whole story coloured by segment; click anywhere to go to that frame. */
export function Timeline({ choices, name, color, at, onPick }: Legend & { choices: string[]; at?: number; onPick?: (frame: number) => void }) {
  return (
    <div className="relative flex h-3 overflow-hidden rounded-full ring-1 ring-black/15">
      {segments(choices).map(({ from, to, value }) => (
        <button key={from} type="button" disabled={!onPick} aria-label={`${name(value)}, khung ${from + 1} đến ${to + 1}`}
          title={`${name(value)}: khung ${from + 1} → ${to + 1}`} onClick={() => onPick?.(from)}
          className="h-full cursor-pointer border-r border-white last:border-0 disabled:cursor-default"
          style={{ flexGrow: to - from + 1, flexBasis: 0, background: color(value) }} />
      ))}
      {at !== undefined && <i className="pointer-events-none absolute top-0 h-full w-0.5 bg-ink ring-1 ring-white" style={{ left: `${((at + 0.5) / choices.length) * 100}%` }} />}
    </div>
  )
}

/**
 * Picture of the frame at one end of a range, so you need not remember which frame number is which scene. With `paper` it shows the whole page up to
 * that frame on the chosen background colour.
 */
function End({ label, value, min, max, pages, frames, paper, onChange }: {
  label: string; value: number; min: number; max: number; pages: PageView[]; frames: Frame[]; paper?: string; onChange: (value: number) => void
}) {
  const frame = frames[value]!
  const { page, cast, key } = pages[frame.pageAt]!
  const slot = LAYOUTS[page.layout]?.slots[frame.index] ?? LAYOUTS.one!.slots[0]!
  const id = `m-${label}-${key}-${frame.index}`
  return (
    <figure className="min-w-0 flex-1 space-y-1">
      <div className="grid h-32 place-items-center overflow-hidden rounded-xl bg-mist">
        {paper ? (
          <ComicPage key={value} id={id} page={page} cast={cast} reveal={frame.index + 1} paper={paper} className="dm-still h-32 w-24 shadow" />
        ) : (
          // Exactly the frame's ratio (h-32 = 128px), otherwise the neighbouring frame shows.
          <div style={{ aspectRatio: `${slot.w} / ${slot.h}`, width: `min(100%, ${(128 * slot.w) / slot.h}px)` }}>
            <ComicPage key={value} id={id} page={page} cast={cast} crop={slot} className="dm-still h-full w-full overflow-hidden" />
          </div>
        )}
      </div>
      <figcaption className="flex items-center justify-center gap-1.5">
        {label} khung
        <input type="number" aria-label={`${label} khung`} className="field w-16 !rounded-lg !px-1 !py-0.5 text-center" min={min + 1} max={max + 1} value={value + 1}
          onChange={(e) => e.target.value && onChange(Math.min(max, Math.max(min, Math.round(Number(e.target.value)) - 1)))} />
      </figcaption>
    </figure>
  )
}

export function RangeDialog({ title, step, hint, pages, frames, choices, fallback, name, color, accent, paper, onApply, children }: Legend & {
  title: string; step: string; hint: string; pages: PageView[]; frames: Frame[]; choices: string[]
  /** Default choice, used for the leftover part when shortening a segment. */
  fallback: string
  /** Colour of the slider bar. */
  accent: string
  paper?: string
  onApply: (result: string[]) => void
  /** Step 1: choose what. */
  children: ReactNode
}) {
  const { picking, setPicking } = useDream()
  if (!picking) return null
  const last = frames.length - 1
  const from = Math.min(picking.from, last)
  const to = Math.min(picking.to, last)
  // Editing an existing segment and shortening it sends the leftover part back to the default, not keeping the old choice.
  const base = picking.was ? applyRange(choices, picking.was.from, picking.was.to, fallback) : choices
  const result = applyRange(base, from, to, picking.value)
  const setFrom = (value: number) => setPicking({ ...picking, from: Math.min(value, to) })
  const setTo = (value: number) => setPicking({ ...picking, to: Math.max(value, from) })
  return (
    <Popup title={title} width="max-w-[520px]" onClose={() => setPicking(null)}>
      <div className="space-y-3 text-[12px] text-ink">
        {children}

        <section className="space-y-2">
          <b>2. {step}</b> <span className="text-[11px] text-neutral-500">{hint}</span>
          <div className="flex gap-2">
            <End label="Từ" value={from} min={0} max={to} pages={pages} frames={frames} paper={paper} onChange={setFrom} />
            <End label="Đến" value={to} min={from} max={last} pages={pages} frames={frames} paper={paper} onChange={setTo} />
          </div>
          <div className="dm-range" style={{ '--from': from / Math.max(1, last), '--to': to / Math.max(1, last), '--color': accent } as CSSProperties}>
            <input type="range" aria-label="Khung bắt đầu" min={0} max={last} value={from} onChange={(e) => setFrom(Number(e.target.value))}
              // When two knobs bunch at the end the first knob must sit on top, otherwise it cannot be dragged out.
              style={{ zIndex: from > last / 2 ? 2 : 1 }} />
            <input type="range" aria-label="Khung kết thúc" min={0} max={last} value={to} onChange={(e) => setTo(Number(e.target.value))} style={{ zIndex: 1 }} />
          </div>
        </section>

        <section className="space-y-1">
          <span className="text-[11px] text-neutral-500">Cả truyện sau khi áp dụng:</span>
          <Timeline choices={result} name={name} color={color} />
          <p className="text-[11px] text-neutral-600">{segments(result).map((s) => `${s.from === s.to ? s.from + 1 : `${s.from + 1}–${s.to + 1}`}: ${name(s.value)}`).join(' · ')}</p>
        </section>

        <div className="flex justify-end gap-2">
          <button type="button" className="chip !px-4" onClick={() => setPicking(null)}>Hủy</button>
          <button type="button" className="btn" onClick={() => {
            setPicking(null)
            onApply(result)
          }}>Áp dụng</button>
        </div>
      </div>
    </Popup>
  )
}
