import { type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Tooltip, type Tip } from '../../../../core/renderer/components/ui/Tooltip'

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
