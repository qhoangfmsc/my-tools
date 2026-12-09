import type { LucideIcon } from 'lucide-react'
import { Tooltip, type Tip } from './Tooltip'

export function IconButton({ icon: Icon, tip, label, onClick, disabled, active, toggle, className = '', size = 17, side, align }: {
  icon: LucideIcon
  /** Empty means no tooltip; then a label is needed. */
  tip?: Tip
  label?: string
  onClick?: () => void
  disabled?: boolean
  active?: boolean
  /** Toggle button: blue background when on, grey icon when off. */
  toggle?: boolean
  className?: string
  size?: number
  side?: 'top' | 'bottom'
  align?: 'left' | 'center' | 'right'
}) {
  const button = (
    <button type="button" aria-label={label ?? tip?.title} aria-pressed={toggle ?? active} disabled={disabled} onClick={onClick}
      className={`ib ${toggle === undefined ? (active ? 'ib-on' : '') : toggle ? 'ib-toggle ib-on' : 'ib-toggle ib-off'} ${className}`}>
      <Icon size={size} strokeWidth={2} />
    </button>
  )
  return tip ? <Tooltip tip={tip} side={side} align={align}>{button}</Tooltip> : button
}
