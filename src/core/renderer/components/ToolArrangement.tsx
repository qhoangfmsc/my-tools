import { GripVertical, Lock, LockOpen, Star } from 'lucide-react'
import { useRef, useState, type KeyboardEvent } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { arrange, moveWithinGroup } from '../../shared/arrange'
import { useCore } from '../store'
import { ToolLockForm } from './LockForms'
import { Section } from './settings'

export const useArrangedTools = () => {
  const { toolOrder, starredTools } = useCore((s) => s.settings)
  return arrange(rendererTools, (t) => t.info.id, toolOrder, starredTools)
}

/** Đánh sao, kéo thả đổi thứ tự và đặt khoá cho tool. */
export function ToolArrangement() {
  const { settings, updateSettings } = useCore()
  const lock = useCore((s) => s.lock)
  const tools = useArrangedTools()
  const [editing, setEditing] = useState<string | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)
  /** Thứ tự đang xem trước trong lúc kéo; thả ra mới lưu. */
  const [preview, setPreview] = useState<string[] | null>(null)
  const dropped = useRef(false)
  const saved = tools.map((t) => t.info.id)
  const ids = preview ?? saved
  const move = (from: string, to: string) => moveWithinGroup(ids, from, to, settings.starredTools)
  const save = (order: string[]) => void updateSettings({ toolOrder: order })

  const end = () => {
    if (dropped.current && preview) save(preview)
    setDragging(null)
    // Giữ bản xem trước tới khi cài đặt mới về, để hàng không nhảy qua lại.
    setTimeout(() => setPreview(null), dropped.current ? 300 : 0)
  }
  const byKey = (id: string) => (event: KeyboardEvent) => {
    const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
    const target = ids[ids.indexOf(id) + step]
    if (!step || !target) return
    event.preventDefault()
    save(move(id, target))
  }

  return (
    <Section title="Tool ở màn chào" open>
      <p className="text-neutral-500">Kéo để đổi thứ tự, sao để đưa lên đầu, ổ khoá để bắt nhập mật khẩu khi vào tool.</p>
      <ul className="space-y-1.5" onDragOver={(e) => dragging && e.preventDefault()} onDrop={(e) => { e.preventDefault(); dropped.current = true }}>
        {ids.map((id) => {
          const { info, icon } = tools.find((t) => t.info.id === id)!
          const starred = settings.starredTools.includes(id)
          const locked = id in lock.tools
          return (
            <li key={id} data-tool={id}
              // Đang mở form khoá thì không kéo, để còn bôi chọn được chữ trong ô.
              draggable={editing !== id}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData('text/plain', id)
                dropped.current = false
                setDragging(id)
              }}
              onDragEnter={() => dragging && dragging !== id && setPreview(move(dragging, id))}
              onDragEnd={end}
              className={`flex flex-wrap items-center gap-2 rounded-2xl bg-white py-1.5 pr-2 pl-1.5 ${dragging === id ? 'opacity-50 ring-2 ring-brand' : ''}`}>
              <button type="button" aria-label={`Đổi chỗ ${info.name}`} title="Kéo, hoặc chọn rồi bấm mũi tên lên xuống" className="cursor-grab p-1 text-neutral-400" onKeyDown={byKey(id)}>
                <GripVertical size={16} />
              </button>
              <img src={icon} width={22} height={22} alt="" draggable={false} />
              <span className="min-w-0 flex-1 truncate text-[13px]">{info.name}</span>
              <button type="button" aria-label={`Đánh sao ${info.name}`} aria-pressed={starred} title={starred ? 'Bỏ sao' : 'Đánh sao'}
                className={`cursor-pointer rounded-full p-1.5 hover:bg-petal ${starred ? 'text-amber-500' : 'text-neutral-400'}`}
                onClick={() => updateSettings({ starredTools: starred ? settings.starredTools.filter((other) => other !== id) : [...settings.starredTools, id] })}>
                <Star size={16} fill={starred ? 'currentColor' : 'none'} />
              </button>
              <button type="button" aria-label={`Khoá ${info.name}`} aria-pressed={locked} title={locked ? 'Đang đặt khoá' : 'Đặt khoá'}
                className={`cursor-pointer rounded-full p-1.5 hover:bg-petal ${locked ? 'text-brand' : 'text-neutral-400'}`}
                onClick={() => setEditing(editing === id ? null : id)}>
                {locked ? <Lock size={16} /> : <LockOpen size={16} />}
              </button>
              {editing === id && <ToolLockForm id={id} onDone={() => setEditing(null)} />}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
