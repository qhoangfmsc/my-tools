import { ChevronDown } from 'lucide-react'
import { useState, type ComponentType, type ReactNode } from 'react'

/** Mục nào đang thu gọn thì nhớ lại, để đổi tab hay đổi khung vẫn giữ nguyên. */
const folded = new Set<string>()

/** Một mục trong bảng chỉnh: tiêu đề to, bấm để thu gọn hoặc mở ra. `id` dùng để nhớ trạng thái. */
export function Section({ id, icon: Icon, title, children }: { id: string; icon: ComponentType<{ size?: number; className?: string }>; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(!folded.has(id))
  const toggle = () => {
    if (open) folded.add(id)
    else folded.delete(id)
    setOpen(!open)
  }
  return (
    <section className="rounded-2xl bg-petal">
      <button type="button" aria-expanded={open} onClick={toggle} className="flex w-full cursor-pointer items-center gap-2 rounded-2xl px-3 py-2.5 text-left">
        <Icon size={16} className="shrink-0 text-brand" />
        <b className="min-w-0 flex-1 truncate text-[14px]">{title}</b>
        <ChevronDown size={16} className={`shrink-0 text-neutral-400 transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && <div className="space-y-2 px-3 pb-3">{children}</div>}
    </section>
  )
}
