import { Check, ChevronUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CLAUDE_MODELS, DEFAULT_MODEL, modelLabel } from '../../../../../core/shared/models'
import { Tooltip } from '../../../../../core/renderer/components/ui/Tooltip'
import { useVoice } from '../../store'

/** Choose the model right beside the input box; applies to the next reply. */
export function ModelPicker() {
  const { sessions, currentId, selectModel } = useVoice()
  const selected = sessions.find((s) => s.id === currentId)?.model ?? DEFAULT_MODEL
  const [open, setOpen] = useState(false)
  const host = useRef<HTMLDivElement>(null)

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
    <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`Model: ${modelLabel(selected)}`} onClick={() => setOpen(!open)}
      className="flex h-7 shrink-0 cursor-pointer items-center gap-0.5 rounded-full px-2 text-[11px] font-medium text-neutral-500 hover:bg-mist hover:text-ink">
      {modelLabel(selected)}
      <ChevronUp size={12} className={`text-neutral-400 transition ${open ? 'rotate-180' : ''}`} />
    </button>
  )

  return (
    <div ref={host} className="no-drag relative flex">
      {open ? button : <Tooltip align="right" tip={{ title: 'Model trả lời', hint: 'Đổi bất cứ lúc nào, áp dụng cho câu tiếp theo' }}>{button}</Tooltip>}
      {open && (
        <ul role="listbox" aria-label="Chọn model" className="absolute right-0 bottom-full z-50 mb-2 w-44 rounded-[18px] border border-black/5 bg-white p-1 shadow-[0_12px_32px_rgb(0_0_0/0.18)]">
          {CLAUDE_MODELS.map((m) => (
            <li key={m.id}>
              <button type="button" role="option" aria-selected={selected === m.id}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-[14px] px-2.5 py-1.5 text-left hover:bg-mist ${selected === m.id ? 'bg-petal' : ''}`}
                onClick={() => {
                  setOpen(false)
                  if (m.id !== selected) void selectModel(m.id)
                }}>
                <span className="flex-1">
                  <span className="block text-[12px] font-medium">{m.label}</span>
                  <span className="block text-[10px] text-neutral-500">{m.hint}</span>
                </span>
                {selected === m.id && <Check size={14} className="text-brand" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
