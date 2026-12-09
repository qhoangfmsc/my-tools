import { type LucideIcon } from 'lucide-react'
import { Tooltip, type Tip } from '../../../../core/renderer/components/ui/Tooltip'

/** A small icon button with a tooltip, used in the toolbar. `keepFocus` keeps the caret in the editor when clicked. */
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
