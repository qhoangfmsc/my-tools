import { ChevronDown, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { dateKey, daysBetween } from '../../../../core/shared/date'

/** A content block with a clear title, collapsible. */
export function Block({ title, icon: Icon, aside, closed, children }: {
  title: string; icon: LucideIcon; aside?: ReactNode; closed?: boolean; children: ReactNode
}) {
  return (
    <details className="group rounded-[22px] border border-black/5 bg-petal" open={!closed}>
      <summary className="flex cursor-pointer list-none items-center gap-2.5 p-3.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand"><Icon size={16} /></span>
        <span className="mr-auto text-[14px] font-semibold">{title}</span>
        {aside}
        <ChevronDown size={16} className="text-neutral-400 group-open:rotate-180" />
      </summary>
      <div className="space-y-3 px-3.5 pb-3.5 leading-relaxed">{children}</div>
    </details>
  )
}

export function Bullets({ title, items, tone = 'text-ink' }: { title?: string; items: string[]; tone?: string }) {
  if (!items.length) return null
  return (
    <div>
      {title && <p className={`text-[12px] font-semibold ${tone}`}>{title}</p>}
      <ul className="list-disc space-y-1 pl-4.5 select-text">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    </div>
  )
}

/** Colour of a 0–100 score. */
export const tone = (score: number) => (score >= 75 ? 'text-brand' : score >= 50 ? 'text-amber-600' : 'text-rose-600')

export const PAGE = 'sheet scroll mx-auto min-h-0 w-full max-w-[920px] space-y-3 text-[13px]'

/** The day the app picked a job up, followed by how many days ago that was. */
export function foundDay(iso: string): string {
  const date = new Date(iso)
  const days = daysBetween(dateKey(date), dateKey())
  return `${date.toLocaleDateString('vi-VN')} (${days > 0 ? `${days} ngày trước` : 'hôm nay'})`
}
