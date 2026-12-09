/**
 * The standard list of every mini app (songs, conversations, analyses…).
 * ListPanel: title, create button, search box, empty state. ListItem: a card with name, preview, date and time,
 * and the pin, rename, delete actions in one place. A new mini app with a list should reuse these two.
 */
import { LoaderCircle, Pencil, Pin, Plus, Search, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { formatStamp } from '../../../shared/text'
import { Delete } from './Delete'
import { IconButton } from './IconButton'
import { Tooltip, type Tip } from './Tooltip'

export function ListPanel({ title, create, header, search, filters, total, shown, empty, children }: {
  title: string
  create: { tip: Tip; onClick: () => void; busy?: boolean }
  /** Secondary button beside the create button. */
  header?: ReactNode
  /** Search box, only shown once there are items. */
  search: { label: string; placeholder: string; value: string; onChange: (value: string) => void }
  /** Filter button beside the search box. */
  filters?: ReactNode
  /** Number of items present and number shown after search and filter. */
  total: number
  shown: number
  empty: { icon: LucideIcon; text: ReactNode }
  children: ReactNode
}) {
  const Empty = empty.icon
  return (
    <div className="sheet scroll min-h-0 space-y-2.5 overflow-x-hidden text-[13px]">
      <div className="flex items-center gap-2">
        <h1 className="mr-auto">{title}</h1>
        {header}
        <IconButton icon={create.busy ? LoaderCircle : Plus} className={`ib-dark ${create.busy ? '[&_svg]:animate-spin' : ''}`} disabled={create.busy} align="right" side="bottom" tip={create.tip} onClick={create.onClick} />
      </div>
      {total > 0 && (
        <div className="flex items-center gap-1.5">
          <label className="field flex min-w-0 flex-1 items-center gap-2 !py-1.5">
            <Search size={14} className="shrink-0 text-neutral-400" />
            <input aria-label={search.label} className="min-w-0 flex-1 bg-transparent outline-none" placeholder={search.placeholder} value={search.value} onChange={(e) => search.onChange(e.target.value)} />
          </label>
          {filters}
        </div>
      )}
      {total === 0 && (
        <div className="grid place-items-center gap-2 py-10 text-center text-neutral-500">
          <Empty size={28} className="text-brand/50" />
          <p>{empty.text}</p>
        </div>
      )}
      {total > 0 && shown === 0 && <p className="py-6 text-center text-neutral-500">Không có mục nào khớp.</p>}
      <ul className="space-y-1.5 pb-2">{children}</ul>
    </div>
  )
}

export function ListItem({ title, preview, date, active, onOpen, thumb, badges, pin, onRename, remove }: {
  title: string
  preview: string
  date: string
  active?: boolean
  onOpen: () => void
  /** Small image at the head of an item (cover art…). */
  thumb?: ReactNode
  /** Small icon saying more about this item, before the buttons. */
  badges?: ReactNode
  pin?: { pinned: boolean; onToggle: () => void }
  onRename?: (title: string) => void
  remove: { label: string; onConfirm: () => void; disabled?: boolean }
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    const next = draft?.trim()
    setDraft(null)
    if (next && next !== title) onRename?.(next)
  }
  const action = 'cursor-pointer rounded-full p-0 hover:text-brand'
  return (
    <li aria-current={active} onClick={onOpen}
      className={`cursor-pointer rounded-[18px] p-3 text-left transition ${active ? 'bg-blush' : 'bg-petal hover:bg-blush'}`}>
      <div className="flex items-start gap-2.5">
      {thumb}
      <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        {draft === null ? (
          <button type="button" className="min-w-0 flex-1 cursor-pointer truncate text-left text-[13px] font-semibold">{title}</button>
        ) : (
          <input aria-label="Tên mới" autoFocus className="min-w-0 flex-1 rounded-md bg-white px-1 text-[13px] font-semibold outline-none" value={draft}
            onClick={(e) => e.stopPropagation()} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) commit()
              if (e.key === 'Escape') {
                e.stopPropagation()
                setDraft(null)
              }
            }} />
        )}
        {badges}
        <span className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {pin && (
            <Tooltip tip={{ title: pin.pinned ? 'Bỏ ghim' : 'Ghim' }} align="right">
              <button type="button" aria-label={pin.pinned ? 'Bỏ ghim' : 'Ghim'} onClick={pin.onToggle} className={`${action} ${pin.pinned ? 'text-brand' : 'text-neutral-400'}`}>
                <Pin size={14} className={pin.pinned ? 'fill-current' : ''} />
              </button>
            </Tooltip>
          )}
          {onRename && (
            <Tooltip tip={{ title: 'Đổi tên' }} align="right">
              <button type="button" aria-label="Đổi tên" onClick={() => setDraft(title)} className={`${action} text-neutral-400`}><Pencil size={14} /></button>
            </Tooltip>
          )}
          <Tooltip tip={{ title: 'Nhấn 2 lần để xóa' }} align="right">
            <Delete compact label={remove.label} disabled={remove.disabled} onConfirm={remove.onConfirm} />
          </Tooltip>
        </span>
      </div>
      <span className="mt-0.5 block truncate text-[11px] text-neutral-500">{preview}</span>
      <span className="mt-1 block text-[10px] text-neutral-400">{formatStamp(new Date(date))}</span>
      </div>
      </div>
    </li>
  )
}
