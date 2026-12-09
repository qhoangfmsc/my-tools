import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

/** The delete button shared by every mini app. Two-step delete: the first click asks "Delete?", the second click deletes. */
export function Delete({ label = 'Xóa', onConfirm, disabled, compact }: {
  label?: string
  onConfirm: () => void
  disabled?: boolean
  /** Sits inside a list card: leaves no margin around the icon. */
  compact?: boolean
}) {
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
