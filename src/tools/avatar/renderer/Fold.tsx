import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'

/** A collapsible section; the app remembers which sections are closed. */
export function Fold({ id, title, closed = false, children }: { id: string; title: string; closed?: boolean; children: ReactNode }) {
  const key = `avatar:fold:${id}`
  const [open, setOpen] = useState(() => (localStorage.getItem(key) ?? (closed ? '0' : '1')) === '1')
  return (
    <details className="panel group" open={open}
      onToggle={(e) => {
        setOpen(e.currentTarget.open)
        localStorage.setItem(key, e.currentTarget.open ? '1' : '0')
      }}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[13px] font-semibold">
        {title}<ChevronDown size={15} className="text-neutral-400 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-2 pt-1">{children}</div>
    </details>
  )
}
