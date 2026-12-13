import { ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { useCore } from '../../../../core/renderer/store'
import { music } from '../../info'
import { usePlayer } from '../player'
import { useMusic } from '../store'
import { Controls } from './Controls'
import { Disc } from './Disc'

/** The card under the top bar's button: what is playing, the controls, and the way into the whole app. */
export function Dropdown({ close }: { close: () => void }) {
  const current = usePlayer((s) => s.current)
  const open = () => {
    close()
    void useCore.getState().openTool(music.id)
  }
  useEffect(() => void useMusic.getState().reload(), [])
  return (
    <div className="lounge space-y-1.5 rounded-xl p-2">
      <button type="button" className="flex w-full cursor-pointer items-center gap-2 rounded-2xl bg-white/70 px-2 py-1.5 text-left hover:bg-white" title="Mở Nghe nhạc" onClick={open}>
        <Disc className="size-9" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12px] font-semibold">{current?.title ?? 'Chưa phát bài nào'}</span>
          <span className="block truncate text-[11px] text-[#5d7f9c]">{current?.artist || 'Mở Nghe nhạc'}</span>
        </span>
        <ChevronRight size={15} className="shrink-0 text-[#5d7f9c]" />
      </button>
      <Controls />
    </div>
  )
}

/** A dot on the button while music plays. */
export function Badge() {
  const playing = usePlayer((s) => s.playing)
  return playing ? <span aria-hidden className="pointer-events-none absolute top-0.5 right-0.5 size-2 rounded-full bg-leaf" /> : null
}
