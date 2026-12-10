import { FilePen, FileText, Globe, ImagePlus, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Switch } from '../../../../core/renderer/components/ui/Switch'
import { Tooltip } from '../../../../core/renderer/components/ui/Tooltip'
import type { ToolSwitches } from '../../shared/types'
import { useAssistant } from '../store'

const SWITCHES: { key: keyof ToolSwitches; icon: LucideIcon; title: string; hint: string }[] = [
  { key: 'web', icon: Globe, title: 'Tìm và đọc web', hint: 'Tự tìm trên mạng khi cần' },
  { key: 'read', icon: FileText, title: 'Đọc file', hint: 'Thư mục làm việc và file đính kèm' },
  { key: 'write', icon: FilePen, title: 'Ghi và sửa file', hint: 'Ở Manual, hỏi trước mỗi lần ghi' }
]

function Row({ icon: Icon, title, hint, children }: { icon: LucideIcon; title: string; hint: string; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-[14px] px-2.5 py-2 hover:bg-mist">
      <Icon size={15} className="shrink-0 text-neutral-500" />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[13px] font-medium">{title}</span>
        <span className="block text-[11px] text-neutral-500">{hint}</span>
      </span>
      {children}
    </label>
  )
}

/** The composer's settings button: attach pictures or files, and what Claude may use in this kind of chat. The menu opens above the composer's left edge (the composer is `relative`). */
export function ComposerOptions({ onAttach }: { onAttach: () => void }) {
  const [open, setOpen] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const settings = useAssistant((s) => s.settings)
  const coding = useAssistant((s) => !!(s.chats.find((c) => c.id === s.chatId)?.focus ?? s.newFocus))
  const updateSettings = useAssistant((s) => s.updateSettings)

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !host.current?.contains(e.target as Node)) {
        e.stopPropagation()
        setOpen(false)
      }
    }
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', close, true)
    return () => {
      window.removeEventListener('pointerdown', close, true)
      window.removeEventListener('keydown', close, true)
    }
  }, [open])

  const button = (
    <button type="button" aria-label="Tuỳ chọn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}
      className={`grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-neutral-500 hover:bg-mist hover:text-ink ${open ? 'bg-mist text-ink' : ''}`}>
      <SlidersHorizontal size={15} />
    </button>
  )

  return (
    <div ref={host} className="flex">
      {open ? button : <Tooltip side="top" tip={{ title: 'Tuỳ chọn', hint: 'Đính kèm ảnh, file và công cụ Claude được dùng' }}>{button}</Tooltip>}
      {open && (
        <div role="dialog" aria-label="Tuỳ chọn" className="absolute bottom-full left-0 z-50 mb-2 w-72 max-w-full rounded-[18px] border border-black/5 bg-white p-1 shadow-[0_12px_32px_rgb(0_0_0/0.18)]">
          <button type="button" className="flex w-full cursor-pointer items-center gap-2.5 rounded-[14px] px-2.5 py-2 text-left hover:bg-mist"
            onClick={() => (setOpen(false), onAttach())}>
            <ImagePlus size={15} className="shrink-0 text-neutral-500" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[13px] font-medium">Đính kèm ảnh, file</span>
              <span className="block text-[11px] text-neutral-500">Hoặc dán, kéo thả vào ô chat</span>
            </span>
          </button>
          {!coding && (
            <>
              <div className="mx-2.5 my-1 h-px bg-black/[0.06]" />
              {SWITCHES.map(({ key, icon, title, hint }) => (
                <Row key={key} icon={icon} title={title} hint={hint}>
                  <Switch checked={settings.tools[key]} label={title} onChange={(on) => void updateSettings({ tools: { ...settings.tools, [key]: on } })} />
                </Row>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}
