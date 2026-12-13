/** The popup on entering the app: once per launch and per new day, until "do not show again today" is ticked. */
import { useEffect, useRef, useState } from 'react'
import { core } from '../../../core/renderer/api'
import { Popup } from '../../../core/renderer/components/ui/Popup'
import { useCore } from '../../../core/renderer/store'
import { dateKey } from '../../../core/shared/date'
import { today } from '../info'
import { api } from './api'
import { Board } from './Board'
import { useToday } from './store'

/** Never over work in progress, nor over the app that already shows the same board. */
function inTheWay() {
  const { activity, screen } = useCore.getState()
  return Object.values(activity).some((state) => state !== 'idle') || (screen.name === 'tool' && screen.id === today.id)
}

export function Startup() {
  const [open, setOpen] = useState(false)
  const [hide, setHide] = useState(false)
  const shownDay = useRef('')

  useEffect(() => {
    const offer = async () => {
      const day = dateKey()
      if (shownDay.current === day || inTheWay() || !(await api.due())) return
      shownDay.current = day
      setHide(false)
      setOpen(true)
      void useToday.getState().load()
    }
    void offer()
    // The app left running overnight: the next look at it is a new day.
    return core.onEvent((e) => e.type === 'window' && e.shown && void offer())
  }, [])

  const close = () => {
    setOpen(false)
    if (hide) void api.hideToday()
  }

  useEffect(() => {
    if (!open) return
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      close()
    }
    window.addEventListener('keydown', escape, true)
    return () => window.removeEventListener('keydown', escape, true)
  }, [open, hide])

  if (!open) return null
  const date = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
  return (
    <Popup title="Thông báo hôm nay" onClose={close} tall className="today-pop" width="max-w-[640px]">
      <div className="flex h-full flex-col gap-2">
        <p className="text-[11px] text-neutral-500">{date}</p>
        <div className="min-h-0 flex-1">
          <Board close={close} />
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-[12px]">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
            Không hiện lại hôm nay
          </label>
          <button type="button" className="btn" onClick={close}>Vào app thôi!</button>
        </footer>
      </div>
    </Popup>
  )
}
