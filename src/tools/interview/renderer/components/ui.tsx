import { ChevronDown, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Một khối nội dung có tiêu đề rõ ràng, thu gọn được. */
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

export const PAGE = 'sheet scroll mx-auto min-h-0 w-full max-w-[920px] space-y-3 text-[13px]'
