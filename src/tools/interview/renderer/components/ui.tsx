import { ChevronDown, LoaderCircle, Trash2, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

/** Nút cho việc chậm: đang chạy thì xoay và khóa. */
export function Action({ busy, icon: Icon, children, onClick, disabled, soft }: {
  busy?: boolean; icon?: LucideIcon; children: ReactNode; onClick: () => void; disabled?: boolean; soft?: boolean
}) {
  return (
    <button type="button" className={`btn ${soft ? 'btn-soft' : ''}`} disabled={busy || disabled} onClick={onClick}>
      {busy ? <LoaderCircle size={15} className="animate-spin" /> : Icon && <Icon size={15} />}
      {children}
    </button>
  )
}

/** Xóa hai bước, tránh bấm nhầm. */
export function Delete({ label = '', onConfirm }: { label?: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <button type="button" aria-label={label || 'Xóa'} title={label || 'Xóa'}
      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full p-1.5 text-[11px] text-neutral-400 hover:text-rose-600"
      onClick={() => (armed ? onConfirm() : setArmed(true))}>
      <Trash2 size={15} />{armed ? <b className="text-rose-600">Xóa?</b> : label}
    </button>
  )
}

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
