import type { ReactNode } from 'react'
import { LEVEL_COLORS } from '../../../core/renderer/components/ui/UsagePanel'
import type { Level } from '../../../core/shared/usage'

const IDLE = '#9ca3af'
export const color = (level: Level | null) => (level === null ? IDLE : LEVEL_COLORS[level])

export function Card({ title, value, note, level, children }: { title: string; value: string; note?: string; level: Level | null; children?: ReactNode }) {
  return (
    <section className="card space-y-1.5 p-3">
      <p className="text-[11px] font-semibold text-neutral-400 uppercase">{title}</p>
      <p className="text-[22px] leading-none font-bold tabular-nums" style={{ color: color(level) }}>{value}</p>
      {note && <p className="text-[11px] text-neutral-500 tabular-nums">{note}</p>}
      {children}
    </section>
  )
}

export function Bar({ value, level }: { value: number; level: Level }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${value}%`, background: color(level) }} />
    </div>
  )
}

/** A frame with a small title. */
export function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-2.5 p-3">
      <p className="text-[11px] font-semibold text-neutral-400 uppercase">{title}</p>
      {children}
    </section>
  )
}

/** A "name … value" row. */
export function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 text-[12px]">
      <span className="shrink-0 text-neutral-500">{label}</span>
      <span className="truncate text-right font-medium tabular-nums">{value}</span>
    </div>
  )
}

export const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2.5'
