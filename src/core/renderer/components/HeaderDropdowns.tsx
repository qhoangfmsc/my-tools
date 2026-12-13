import { useEffect, useRef, useState } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { isLocked } from '../../shared/lock'
import { useCore } from '../store'
import { Tooltip } from './ui/Tooltip'

/** Tools that offer a card in the top bar (`ToolInfo.dropdown`), in Home order. */
const dropdownTools = rendererTools.filter((t) => t.info.dropdown)

function DropdownButton({ id, icon, title, hint }: { id: string; icon: string; title: string; hint: string }) {
  const parts = useCore((s) => s.modules[id]?.dropdown)
  const locked = useCore((s) => isLocked(s.lock, id))
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    // Before the app's own Esc handling: the card is what closes first.
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
    }
    window.addEventListener('pointerdown', away, true)
    window.addEventListener('keydown', escape, true)
    return () => {
      window.removeEventListener('pointerdown', away, true)
      window.removeEventListener('keydown', escape, true)
    }
  }, [open])

  const press = async () => {
    // A locked tool asks for its password first.
    if (locked) return useCore.getState().openTool(id)
    if (!open && !(await useCore.getState().loadTool(id))) return
    setOpen(!open)
  }

  const Content = parts?.Content
  const Badge = parts?.Badge
  return (
    <div ref={box}>
      <Tooltip side="bottom" align="right" tip={{ title, hint }}>
        <button type="button" aria-label={title} aria-expanded={open} className={`ib relative ${open ? 'ib-on' : ''}`} onClick={() => void press()}>
          <img src={icon} alt="" width={20} height={20} className="size-5 rounded-md" />
          {Badge && !locked && <Badge />}
        </button>
      </Tooltip>
      {open && !locked && Content && (
        <div role="dialog" aria-label={title} className="pop no-drag absolute top-full right-0 z-40 mt-1 w-[280px] max-w-full rounded-2xl border border-black/10 bg-white p-2.5 text-ink shadow-xl">
          <Content close={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}

/** The top-bar buttons of the dropdown cards. */
export function DropdownButtons() {
  const here = useCore((s) => (s.screen.name === 'tool' ? s.screen.id : null))
  // Inside the tool itself its card would only repeat the screen.
  return dropdownTools.filter(({ info }) => info.id !== here)
    .map(({ info, icon }) => <DropdownButton key={info.id} id={info.id} icon={icon} title={info.dropdown!.title} hint={info.dropdown!.hint} />)
}
