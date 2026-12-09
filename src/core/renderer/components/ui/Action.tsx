import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** A button for slow work: spins and locks while running. */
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
