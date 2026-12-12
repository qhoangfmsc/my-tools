/** Floating list of sound effects, opened to the left of its button: each item can be previewed, clicking it adds or removes it. */
import { Play } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { fileRef, SOUND_NAMES } from '../shared/sound'
import { SOUNDS, type SoundFile } from '../shared/types'

const GAP = 8

export function SoundPicker({ anchor, files, chosen, full, toggle, preview, close }: {
  anchor: HTMLElement; files: SoundFile[]; chosen: string[]; full: boolean
  toggle: (ref: string) => void; preview: (ref: string) => void; close: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState({ top: 0, right: 0 })
  const items = [...files.map((f) => ({ ref: fileRef(f.id), name: f.name })), ...SOUNDS.map((s) => ({ ref: s, name: SOUND_NAMES[s] }))]

  // Beside the button, kept inside the window.
  useLayoutEffect(() => {
    const at = anchor.getBoundingClientRect()
    const height = box.current?.offsetHeight ?? 0
    setPlace({ top: Math.max(GAP, Math.min(at.top, innerHeight - height - GAP)), right: innerWidth - at.left + GAP })
  }, [anchor])

  // Closes on a click elsewhere or Esc; Esc is caught first so the story viewer stays open.
  useEffect(() => {
    const down = (e: PointerEvent) => !box.current?.contains(e.target as Node) && !anchor.contains(e.target as Node) && close()
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      close()
    }
    addEventListener('pointerdown', down, true)
    addEventListener('keydown', key, true)
    return () => {
      removeEventListener('pointerdown', down, true)
      removeEventListener('keydown', key, true)
    }
  }, [anchor, close])

  return createPortal(
    <div ref={box} role="dialog" aria-label="Chọn tiếng động" style={place}
      className="pop fixed z-50 grid max-h-[80vh] w-[360px] grid-cols-3 gap-1 overflow-y-auto rounded-2xl border border-black/10 bg-white p-1.5 text-[12px] text-ink shadow-xl">
      {items.map(({ ref, name }) => {
        const on = chosen.includes(ref)
        return (
          <div key={ref} className={`flex min-w-0 items-center rounded-lg ${on ? 'bg-blush text-brand' : 'hover:bg-mist'}`}>
            <button type="button" aria-label={`Nghe thử ${name}`} title="Nghe thử" onClick={() => preview(ref)}
              className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-neutral-500 hover:text-brand">
              <Play size={11} fill="currentColor" />
            </button>
            <button type="button" aria-pressed={on} disabled={full && !on} title={on ? `Bỏ tiếng ${name}` : `Thêm tiếng ${name}`} onClick={() => toggle(ref)}
              className={`min-w-0 flex-1 cursor-pointer truncate py-1.5 pr-1.5 text-left disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'font-semibold' : ''}`}>
              {name}
            </button>
          </div>
        )
      })}
    </div>,
    document.body
  )
}
