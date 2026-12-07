import { Check, ChevronLeft, CircleAlert, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useCore } from '../../../../core/renderer/store'
import type { Song } from '../../shared/types'
import { LIMITS } from '../../shared/types'
import { useAutosave, type SaveState } from '../useAutosave'
import { usePlayer } from '../usePlayer'
import { useCompose } from '../store'
import { Editor } from './Editor'
import { MediaPanel } from './MediaPanel'
import { Takes } from './Takes'
import { Delete } from './ui'

const STATUS: Record<SaveState, string> = { idle: '', dirty: 'Chưa lưu…', saving: 'Đang lưu…', saved: 'Đã lưu', error: 'Chưa lưu được' }

/** Một bài: tên, nhạc, lời, các đoạn ghi âm. Mọi sửa đổi tự lưu. */
export function SongView({ song }: { song: Song }) {
  const wide = useCore((s) => s.settings.windowMode === 'window')
  const { select, remove, pending } = useCompose()
  const save = useAutosave(song.id)
  const [title, setTitle] = useState(song.title)
  const [semitones, setSemitones] = useState(song.semitones)
  const audio = usePlayer(song, semitones)

  // Đổi nhạc thì máy chủ đã đưa tone về gốc.
  useEffect(() => setSemitones(song.semitones), [song.mediaKind, song.mediaRef])

  return (
    <div className="sheet scroll min-h-0 overflow-x-hidden space-y-3 text-[13px]">
      <div className="flex items-center gap-2">
        {!wide && (
          <button type="button" aria-label="Về danh sách" title="Về danh sách" className="ib ib-mini" onClick={() => select(null)}><ChevronLeft size={16} /></button>
        )}
        <input aria-label="Tên bài hát" className="min-w-0 flex-1 rounded-xl bg-transparent px-1 py-1 text-[19px] font-semibold outline-none placeholder:text-neutral-300 focus:bg-petal"
          placeholder="Tên bài hát" maxLength={LIMITS.title} autoFocus={!song.title && !song.content} value={title}
          onChange={(e) => { setTitle(e.target.value); save.schedule({ title: e.target.value }) }} />
        <button type="button" disabled={save.state !== 'error'} onClick={() => void save.flush()} aria-live="polite"
          className={`flex shrink-0 items-center gap-1 text-[11px] ${save.state === 'error' ? 'cursor-pointer font-semibold text-rose-600' : 'text-neutral-400'}`}>
          {save.state === 'saving' ? <LoaderCircle size={12} className="animate-spin" /> : save.state === 'saved' ? <Check size={12} /> : save.state === 'error' ? <CircleAlert size={12} /> : null}
          {STATUS[save.state]}{save.state === 'error' && ' · Thử lại'}
        </button>
        <Delete label="Xóa bài hát" disabled={!!pending[`song:${song.id}`]} onConfirm={() => { save.discard(); void remove(song.id) }} />
      </div>
      <MediaPanel song={song} audio={audio} semitones={semitones} onSemitones={(n) => { setSemitones(n); save.schedule({ semitones: n }) }} />
      <Editor html={song.content} onChange={(content) => save.schedule({ content })} />
      <Takes song={song} audio={audio} />
    </div>
  )
}
