import { BookMarked, Check, ChevronLeft, CircleAlert, CircleCheck, Lightbulb, LoaderCircle, Mic, PanelLeftOpen, Pencil, PenLine, Pin, PinOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { useCore } from '../../../../core/renderer/store'
import { STATUSES, type Song, type SongStatus } from '../../shared/types'
import { LIMITS } from '../../shared/types'
import { useAutosave, type SaveState } from '../useAutosave'
import { stopTake } from '../takePlayer'
import { usePlayer } from '../usePlayer'
import { useCompose } from '../store'
import { Editor } from './Editor'
import { Lines } from './Lines'
import { MediaPanel } from './MediaPanel'
import { Suggest } from './Suggest'
import { Delete } from './ui'

const SAVE_TIP: Record<SaveState, string> = { idle: '', dirty: 'Chưa lưu…', saving: 'Đang lưu…', saved: 'Đã lưu', error: 'Chưa lưu được' }
type Mode = 'write' | 'sing'

/** Ý tưởng → đang viết → xong. Bấm để chuyển sang trạng thái kế. */
const STATUS_INFO = {
  idea: { icon: Lightbulb, label: 'Ý tưởng' },
  writing: { icon: PenLine, label: 'Đang viết' },
  done: { icon: CircleCheck, label: 'Xong' }
} as const
const nextStatus = (s: SongStatus) => STATUSES[(STATUSES.indexOf(s) + 1) % STATUSES.length]!

const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/** Một bài: tên, nhạc, rồi hoặc soạn lời hoặc thu âm theo từng câu. Mọi sửa đổi tự lưu. */
export function SongView({ song }: { song: Song }) {
  const wide = useCore((s) => s.settings.windowMode === 'window')
  const { select, remove, pending, listOpen, toggleList, closeSuggest, save: saveNow, rhymes, rhymesOpen, toggleRhymes } = useCompose()
  const save = useAutosave(song.id)
  const [title, setTitle] = useState(song.title)
  const [semitones, setSemitones] = useState(song.semitones)
  const [marks, setMarks] = useState(song.marks)
  // Bài đã có lời thì vào thẳng chế độ thu âm; bài mới thì soạn trước.
  const [mode, setMode] = useState<Mode>(song.content ? 'sing' : 'write')
  const audio = usePlayer(song, semitones)
  const status = STATUS_INFO[song.status]

  // Đổi nhạc thì máy chủ đã đưa tone về gốc và xóa mốc cũ không còn hợp.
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
        audio.playing ? audio.pause() : void audio.play()
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target) && e.key.toLowerCase() === 'h') {
        toggleRhymes()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="sheet scroll min-h-0 overflow-x-hidden space-y-3 text-[13px]">
      <div className="flex items-center gap-1">
        {wide && !listOpen && <IconButton icon={PanelLeftOpen} size={16} className="ib-plain" align="left" tip={{ title: 'Hiện danh sách bài', hint: 'Chuyển nhanh sang bài khác' }} onClick={toggleList} />}
        {!wide && <IconButton icon={ChevronLeft} size={16} className="ib-mini" tip={{ title: 'Về danh sách', keys: 'Escape' }} align="left" onClick={() => select(null)} />}
        <input aria-label="Tên bài hát" className="min-w-0 flex-1 rounded-xl bg-transparent px-1 py-1 text-[19px] font-semibold outline-none placeholder:text-neutral-300 focus:bg-petal"
          placeholder="Tên bài hát" maxLength={LIMITS.title} autoFocus={!song.title && !song.content} value={title}
          onChange={(e) => { setTitle(e.target.value); save.schedule({ title: e.target.value }) }} />
        <span role="status" aria-live="polite" aria-label={SAVE_TIP[save.state]} title={SAVE_TIP[save.state]} className="shrink-0">
          {save.state === 'saving' ? <LoaderCircle size={14} className="animate-spin text-neutral-400" /> : save.state === 'saved' ? <Check size={14} className="text-neutral-400" /> : save.state === 'dirty' ? <span className="block size-1.5 rounded-full bg-neutral-300" /> : null}
        </span>
        {save.state === 'error' && <IconButton icon={CircleAlert} size={15} className="ib-mini text-rose-600" align="right" tip={{ title: 'Chưa lưu được', hint: 'Bấm để thử lại' }} onClick={() => void save.flush()} />}
        <IconButton icon={status.icon} size={16} className="ib-plain" align="right"
          tip={{ title: `Trạng thái: ${status.label}`, hint: `Bấm để chuyển sang “${STATUS_INFO[nextStatus(song.status)].label}”` }} onClick={() => void saveNow(song.id, { status: nextStatus(song.status) })} />
        <IconButton icon={song.pinned ? Pin : PinOff} size={16} className={song.pinned ? 'ib-on [&_svg]:fill-current' : 'ib-plain'} align="right"
          tip={{ title: song.pinned ? 'Bỏ ghim' : 'Ghim lên đầu danh sách' }} onClick={() => void saveNow(song.id, { pinned: !song.pinned })} />
        <IconButton icon={BookMarked} size={16} className={rhymesOpen ? 'ib-on' : 'ib-plain'} align="right" toggle={rhymesOpen}
          tip={{ title: rhymesOpen ? 'Ẩn vần đã tra' : `Vần đã tra${rhymes.length ? ` (${rhymes.length})` : ''}`, hint: 'Khay giữ các từ vừa tra vần để nhìn khi sáng tác', keys: 'H' }} onClick={toggleRhymes} />
        <div className="flex shrink-0 items-center rounded-full bg-petal p-0.5" role="group" aria-label="Chế độ">
          <IconButton icon={Pencil} size={15} className={mode === 'write' ? 'ib-dark' : 'ib-plain'} tip={{ title: 'Soạn lời', hint: 'Viết và sửa lời; hợp âm viết trong ngoặc vuông, ví dụ [Am]', keys: 'Command+1' }} align="right" onClick={() => change('write')} />
          <IconButton icon={Mic} size={15} className={mode === 'sing' ? 'ib-dark' : 'ib-plain'} tip={{ title: 'Thu âm từng câu', hint: 'Mỗi dòng hoặc câu của lời là một hàng để ghi âm', keys: 'Command+2' }} align="right" onClick={() => change('sing')} />
        </div>
        <Delete label="Xóa bài hát" disabled={!!pending[`song:${song.id}`]} onConfirm={() => { save.discard(); void remove(song.id) }} />
      </div>
      <MediaPanel song={song} audio={audio} semitones={semitones} onSemitones={(n) => { setSemitones(n); save.schedule({ semitones: n }) }} />
      {/* Khung soạn luôn giữ nguyên (chỉ ẩn) để đổi chế độ không nạp lại nội dung cũ đè lên chữ vừa gõ. */}
      <div hidden={mode !== 'write'} data-suggest><Editor html={song.content} onChange={(content) => save.schedule({ content })} /></div>
      {mode === 'sing' && <Lines song={song} audio={audio} semitones={semitones} marks={marks} onMarks={updateMarks} onWrite={() => change('write')} />}
      <Suggest />
    </div>
  )
}
