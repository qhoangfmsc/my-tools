import { LoaderCircle, Trash2, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Tooltip, type Tip } from '../../../../core/renderer/components/ui/Tooltip'

/** Nút cho việc chậm: đang chạy thì xoay và khóa. */
export function Action({ busy, icon: Icon, children, onClick, disabled, soft, className = '' }: {
  busy?: boolean; icon?: LucideIcon; children: ReactNode; onClick: () => void; disabled?: boolean; soft?: boolean; className?: string
}) {
  return (
    <button type="button" className={`btn ${soft ? 'btn-soft' : ''} ${className}`} disabled={busy || disabled} onClick={onClick}>
      {busy ? <LoaderCircle size={15} className="animate-spin" /> : Icon && <Icon size={15} />}
      {children}
    </button>
  )
}

/** Xóa hai bước, tránh bấm nhầm: bấm lần đầu hỏi "Xóa?", bấm lần hai mới xóa. */
export function Delete({ label = 'Xóa', onConfirm, disabled, compact }: { label?: string; onConfirm: () => void; disabled?: boolean; compact?: boolean }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <button type="button" aria-label={label} title={compact ? undefined : label} disabled={disabled}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full ${compact ? 'p-0' : 'p-1.5'} text-[11px] ${armed ? 'text-rose-600' : 'text-neutral-400'} hover:text-rose-600 disabled:cursor-default disabled:opacity-40`}
      onClick={() => (armed ? onConfirm() : setArmed(true))}>
      <Trash2 size={compact ? 14 : 15} />{armed && <b className="text-rose-600">Xóa?</b>}
    </button>
  )
}

/** Nút icon nhỏ có tooltip, dùng trong thanh công cụ. `keepFocus` giữ con trỏ trong khung soạn khi bấm. */
export function Tool({ icon: Icon, tip, on, onClick, disabled, keepFocus }: {
  icon: LucideIcon; tip: Tip; on?: boolean; onClick: () => void; disabled?: boolean; keepFocus?: boolean
}) {
  return (
    <Tooltip tip={tip} side="bottom">
      <button type="button" aria-label={tip.title} aria-pressed={on} disabled={disabled} onClick={onClick}
        onMouseDown={keepFocus ? (e) => e.preventDefault() : undefined}
        className={`grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg transition disabled:cursor-default disabled:opacity-35 ${on ? 'bg-blush text-brand' : 'text-neutral-500 hover:bg-white hover:text-ink'}`}>
        <Icon size={16} />
      </button>
    </Tooltip>
  )
}
