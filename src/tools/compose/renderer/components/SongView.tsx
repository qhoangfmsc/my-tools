import { Check, ChevronDown, ChevronLeft, CircleAlert, LoaderCircle, Mic, PanelLeftOpen, Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { useCore } from '../../../../core/renderer/store'
import { LIMITS, STATUSES, type Song, type SongStatus } from '../../shared/types'
import { STATUS_LABEL } from './SongList'
import { useAutosave, type SaveState } from '../useAutosave'
import { stopTake } from '../takePlayer'
import { usePlayer } from '../usePlayer'
import { useCompose } from '../store'
import { Editor } from './Editor'
import { Lines } from './Lines'
import { MediaPanel } from './MediaPanel'
import { RhymeBoard } from './RhymeBoard'
import { Suggest } from './Suggest'

const SAVE_TIP: Record<SaveState, string> = { idle: '', dirty: 'Chưa lưu…', saving: 'Đang lưu…', saved: 'Đã lưu', error: 'Chưa lưu được' }
type Mode = 'write' | 'sing'
/** From this width up, split into two columns. */
const SPLIT_WIDTH = 840

const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/** One song: name, music, then either write lyrics or record line by line. Every change saves itself. */
export function SongView({ song }: { song: Song }) {
  const wide = useCore((s) => s.settings.windowMode === 'window')
  const { select, listOpen, toggleList, closeSuggest, save: saveNow } = useCompose()
  const save = useAutosave(song.id)
  const [title, setTitle] = useState(song.title)
  const [semitones, setSemitones] = useState(song.semitones)
  const [marks, setMarks] = useState(song.marks)
  // A song that already has lyrics goes straight into recording mode; a new song starts with writing.
  const [mode, setMode] = useState<Mode>(song.content ? 'sing' : 'write')
  const audio = usePlayer(song, semitones)
  // If wide enough split into two columns: lyrics and takes on the left, music stacked vertically on the right; if narrow the music sits on one row.
  const box = useRef<HTMLDivElement>(null)
  const [split, setSplit] = useState(false)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(([entry]) => setSplit((entry?.contentRect.width ?? 0) >= SPLIT_WIDTH))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  // Changing the music: the server already reset the key to the original and cleared old marks that no longer fit.
  useEffect(() => {
    setSemitones(song.semitones)
    setMarks(song.marks)
  }, [song.mediaKind, song.mediaRef])
  useEffect(() => () => { stopTake(); closeSuggest() }, [])

  const change = (next: Mode) => {
    if (next !== mode) void save.flush()
    setMode(next)
  }
  const updateMarks = (next: Record<string, number>) => {
    setMarks(next)
    save.schedule({ marks: next })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return
      if (e.metaKey && !e.ctrlKey && !e.altKey && (e.key === '1' || e.key === '2')) {
        e.preventDefault()
        change(e.key === '1' ? 'write' : 'sing')
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target) && e.key.toLowerCase() === 'm' && audio.ready) {
        if (audio.playing) audio.pause()
        else void audio.play()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const media = <MediaPanel song={song} audio={audio} semitones={semitones} onSemitones={(n) => { setSemitones(n); save.schedule({ semitones: n }) }} side={split} />

  return (
    <div ref={box} className="sheet flex min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <div className="flex shrink-0 items-center gap-1">
        {wide && !listOpen && <IconButton icon={PanelLeftOpen} size={16} className="ib-plain" align="left" tip={{ title: 'Hiện danh sách bài', hint: 'Chuyển nhanh sang bài khác' }} onClick={toggleList} />}
        {!wide && <IconButton icon={ChevronLeft} size={16} className="ib-mini" tip={{ title: 'Về danh sách', keys: 'Escape' }} align="left" onClick={() => select(null)} />}
        <input aria-label="Tên bài hát" className="min-w-0 flex-1 rounded-xl bg-transparent px-1 py-1 text-[19px] font-semibold outline-none placeholder:text-neutral-300 focus:bg-petal"
          placeholder="Tên bài hát" maxLength={LIMITS.title} autoFocus={!song.title && !song.content} value={title}
          onChange={(e) => { setTitle(e.target.value); if (e.target.value.trim()) save.schedule({ title: e.target.value }) }}
          onBlur={() => { if (!title.trim()) setTitle(song.title) }} />
        <span role="status" aria-live="polite" aria-label={SAVE_TIP[save.state]} title={SAVE_TIP[save.state]} className="shrink-0">
          {save.state === 'saving' ? <LoaderCircle size={14} className="animate-spin text-neutral-400" /> : save.state === 'saved' ? <Check size={14} className="text-neutral-400" /> : save.state === 'dirty' ? <span className="block size-1.5 rounded-full bg-neutral-300" /> : null}
        </span>
        {save.state === 'error' && <IconButton icon={CircleAlert} size={15} className="ib-mini text-rose-600" align="right" tip={{ title: 'Chưa lưu được', hint: 'Bấm để thử lại' }} onClick={() => void save.flush()} />}
        {/* Song status: picked from a list, with a down arrow to show it can be clicked. */}
        <label className="relative shrink-0" title="Trạng thái của bài">
          <select aria-label="Trạng thái của bài" value={song.status} onChange={(e) => void saveNow(song.id, { status: e.target.value as SongStatus })}
            className="cursor-pointer appearance-none rounded-full bg-petal py-1.5 pr-7 pl-3 text-[12px] font-medium outline-none hover:bg-blush focus-visible:ring-2 focus-visible:ring-brand/40">
            {STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
          </select>
          <ChevronDown size={13} aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-neutral-500" />
        </label>
        <div className="flex shrink-0 items-center rounded-full bg-petal p-0.5" role="group" aria-label="Chế độ">
          <IconButton icon={Pencil} size={15} className={mode === 'write' ? 'ib-dark' : 'ib-plain'} tip={{ title: 'Soạn lời', hint: 'Viết và sửa lời; hợp âm viết trong ngoặc vuông, ví dụ [Am]', keys: 'Command+1' }} align="right" onClick={() => change('write')} />
          <IconButton icon={Mic} size={15} className={mode === 'sing' ? 'ib-dark' : 'ib-plain'} tip={{ title: 'Thu âm từng câu', hint: 'Mỗi dòng hoặc câu của lời là một hàng để ghi âm', keys: 'Command+2' }} align="right" onClick={() => change('sing')} />
        </div>
      </div>
      {/* Two columns with a CSS grid, never moving in the UI tree so the YouTube frame is not reloaded when the layout changes.
          The two columns take all the remaining height and each frame scrolls itself; in a narrow space (one column) they scroll together. */}
      <div className={split ? 'grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_25rem] gap-3' : 'scroll min-h-0 flex-1 space-y-3 overflow-y-auto'}>
        <div className={split ? 'col-start-2 row-start-1 flex min-h-0 flex-col gap-3' : 'space-y-3'}>
          {media}
          <RhymeBoard fill={split} />
        </div>
        <div className={split ? 'scroll col-start-1 row-start-1 flex min-h-0 flex-col gap-3 overflow-y-auto overflow-x-hidden pr-1' : 'space-y-3'}>
          {/* The editor frame always stays mounted (only hidden) so switching modes does not reload old content over the text just typed. */}
          <div className={mode === 'write' ? 'min-h-full flex-1' : 'hidden'} data-suggest><Editor html={song.content} onChange={(content) => save.schedule({ content })} /></div>
          {mode === 'sing' && <Lines song={song} audio={audio} semitones={semitones} marks={marks} onMarks={updateMarks} onWrite={() => change('write')} />}
        </div>
      </div>
      <Suggest />
    </div>
  )
}
