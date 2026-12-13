/** Background music picker popup: choose a track, preview it, then choose the frame range to apply it to. */
import { Pause, Play, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { core } from '../../../core/renderer/api'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { reportError } from '../../../core/renderer/store'
import { markersOf } from '../shared/ranges'
import { fileRef, musicColor, musicName } from '../shared/sound'
import { MOODS, type Dream, type Mood } from '../shared/types'
import { api } from './api'
import type { Frame } from './Editor'
import { RangeDialog, type PageView } from './RangeDialog'
import { Soundscape } from './soundscape'
import { useDream } from './store'

export const saveMusic = (dreamId: string, frames: Frame[], choices: string[]) =>
  api.audio.music(dreamId, markersOf(choices, 'auto').map(([at, music]) => {
    const { partId, page, index } = frames[at]!
    return { partId, page, index, music }
  }))

/**
 * Previews the track chosen in the popup. Uses its own player so it is audible even when the story is muted,
 * and stops with the popup.
 */
function usePreview(ref: string) {
  const player = useRef<Soundscape | null>(null)
  useEffect(() => {
    const scape = new Soundscape(new AudioContext(), api.files.read, reportError)
    player.current = scape
    const off = core.onEvent((event) => event.type === 'window' && scape.pause(!event.shown))
    return () => {
      off()
      scape.close(0.1)
      player.current = null
    }
  }, [])
  useEffect(() => player.current?.setMusic(ref, true), [ref])
}

export function MusicDialog({ dream, pages, frames, choices, moods }: { dream: Dream; pages: PageView[]; frames: Frame[]; choices: string[]; moods: Mood[] }) {
  const { picking, setPicking, change, addSound, settings } = useDream()
  const input = useRef<HTMLInputElement>(null)
  const [on, setOn] = useState(true)
  // "Change with the scene" previews the music of the frame where the segment starts.
  const heard = !picking ? 'off' : picking.value === 'auto' ? moods[Math.min(picking.from, moods.length - 1)]! : picking.value
  usePreview(on ? heard : 'off')
  if (!picking) return null
  const { files } = settings
  const option = (ref: string) => (
    <button key={ref} type="button" aria-pressed={picking.value === ref} onClick={() => (setOn(true), setPicking({ ...picking, value: ref }))}
      className={`chip flex max-w-full items-center gap-1.5 !text-[12px] ${picking.value === ref ? 'chip-on !border-brand' : ''}`}>
      <i className="size-2.5 shrink-0 rounded-full" style={{ background: musicColor(ref, files) }} />
      <span className="truncate">{musicName(ref, files)}</span>
    </button>
  )
  return (
    <RangeDialog title="Nhạc nền" step="Phát ở đoạn nào" hint="kéo hai nút tròn; nhạc hết sớm thì tự lặp" pages={pages} frames={frames} choices={choices}
      fallback="auto" name={(ref) => musicName(ref, files)} color={(ref) => musicColor(ref, files)} accent={musicColor(picking.value, files)}
      onApply={(result) => void change(() => saveMusic(dream.id, frames, result))}>
      <section className="space-y-1.5">
        <b>1. Chọn nhạc</b> <span className="text-[11px] text-neutral-500">bấm vào bản nào là nghe thử bản đó</span>
        <div className="flex flex-wrap gap-1.5">
          {MOODS.map(option)}
          {files.map((f) => option(fileRef(f.id)))}
          {option('off')}
          {option('auto')}
          <button type="button" className="chip flex items-center gap-1.5 border-dashed !text-[12px]" onClick={() => input.current?.click()}><Upload size={12} />Tải nhạc của tôi</button>
          <input ref={input} type="file" accept="audio/*" hidden onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            const ref = file && (await addSound(file, 'music'))
            if (ref) {
              setOn(true)
              setPicking({ ...picking, value: ref })
            }
          }} />
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-petal p-1.5">
          <IconButton icon={on && heard !== 'off' ? Pause : Play} className="ib-mini" disabled={heard === 'off'}
            tip={{ title: on ? 'Dừng nghe thử' : 'Nghe thử' }} onClick={() => setOn(!on)} />
          <span className="min-w-0 flex-1 truncate">
            {heard === 'off' ? 'Đoạn này sẽ không có nhạc' : (
              <>
                {on ? 'Đang nghe thử: ' : 'Nghe thử: '}<b>{musicName(heard, files)}</b>
                {picking.value === 'auto' && ' (nhạc của khung bắt đầu)'}
              </>
            )}
          </span>
        </div>
      </section>
    </RangeDialog>
  )
}
