import { CircleCheck, CirclePlay, FileAudio, Lightbulb, LoaderCircle, Mic, Music, PanelLeftClose, PenLine, Pin, Plus, Search } from 'lucide-react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { useMemo, useState } from 'react'
import { useCore } from '../../../../core/renderer/store'
import { stripChords } from '../../shared/chords'
import { htmlToText, songName } from '../../shared/text'
import { STATUSES, type Song, type SongStatus } from '../../shared/types'
import { useCompose } from '../store'

const STATUS_ICON = { idea: Lightbulb, writing: PenLine, done: CircleCheck } as const
const STATUS_LABEL: Record<SongStatus, string> = { idea: 'Ý tưởng', writing: 'Đang viết', done: 'Xong' }

/** Bỏ dấu và hoa thường để tìm "dem" ra "Đêm". */
const fold = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')

function StatusIcon({ status }: { status: SongStatus }) {
  const Icon = STATUS_ICON[status]
  return <Icon size={12} aria-label={STATUS_LABEL[status]} className={`shrink-0 ${status === 'done' ? 'text-emerald-500' : 'text-neutral-400'}`} />
}

function Item({ song, text, takes, active, onOpen }: { song: Song; text: string; takes: number; active: boolean; onOpen: () => void }) {
  // Có tên riêng thì xem trước là lời; chưa có tên thì dòng đầu đã làm tên, xem trước từ dòng sau.
  const lines = text.split('\n').filter(Boolean)
  const preview = (song.title.trim() ? lines : lines.slice(1)).join(' · ').slice(0, 100)
  return (
    <li>
      <button type="button" aria-current={active} onClick={onOpen}
        className={`w-full cursor-pointer rounded-[18px] p-3 text-left transition ${active ? 'bg-blush' : 'bg-petal hover:bg-blush'}`}>
        <span className="flex items-center gap-1.5">
          {song.pinned && <Pin size={11} aria-label="Đã ghim" className="shrink-0 fill-current text-brand" />}
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{songName(song)}</span>
          <StatusIcon status={song.status} />
          {song.mediaKind === 'file' && <FileAudio size={12} aria-label="Có file nhạc" className="shrink-0 text-neutral-400" />}
          {song.mediaKind === 'youtube' && <CirclePlay size={12} aria-label="Có nhạc YouTube" className="shrink-0 text-neutral-400" />}
          {takes > 0 && <span aria-label={`${takes} đoạn ghi âm`} className="flex shrink-0 items-center gap-0.5 text-[11px] text-neutral-500"><Mic size={11} />{takes}</span>}
        </span>
        <span className="mt-0.5 block truncate text-[11px] text-neutral-500">{preview || 'Chưa có lời'}</span>
        <span className="mt-1 block text-[10px] text-neutral-400">{new Date(song.updatedAt).toLocaleDateString('vi-VN')}</span>
      </button>
    </li>
  )
}

/** Kho các bài đã sáng tác: tìm, mở, tạo mới. */
export function SongList() {
  const { songs, takes, songId, query, pending, select, set, create, toggleList } = useCompose()
  const [only, setOnly] = useState<SongStatus | null>(null)
  const wide = useCore((s) => s.settings.windowMode === 'window')
  const texts = useMemo(() => new Map(songs.map((s) => [s.id, stripChords(htmlToText(s.content))])), [songs])
  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of takes) map.set(t.songId, (map.get(t.songId) ?? 0) + 1)
    return map
  }, [takes])
  const shown = useMemo(() => {
    const q = fold(query.trim())
    const found = songs.filter((s) => (!only || s.status === only) && (!q || fold(`${s.title}\n${texts.get(s.id)}`).includes(q)))
    // Bài ghim lên đầu; trong cùng nhóm giữ thứ tự mới sửa nhất trước.
    return [...found.filter((s) => s.pinned), ...found.filter((s) => !s.pinned)]
  }, [songs, texts, query, only])

  return (
    <div className="sheet scroll min-h-0 overflow-x-hidden space-y-2.5 text-[13px]">
      <div className="flex items-center gap-2">
        <h1 className="mr-auto">Sáng tác</h1>
        {wide && songId && <IconButton icon={PanelLeftClose} size={16} className="ib-plain" align="right" tip={{ title: 'Ẩn danh sách', hint: 'Chỉ còn bài đang mở; mở lại bằng nút ở đầu bài' }} onClick={toggleList} />}
        <IconButton icon={pending.create ? LoaderCircle : Plus} className={`ib-dark ${pending.create ? '[&_svg]:animate-spin' : ''}`} disabled={!!pending.create} align="right"
          tip={{ title: 'Bài mới', hint: 'Bắt đầu một bài hát mới', keys: 'Command+N' }} onClick={() => void create()} />
      </div>
      {songs.length > 0 && (
        <div className="flex items-center gap-1.5">
          <label className="field flex min-w-0 flex-1 items-center gap-2 !py-1.5">
            <Search size={14} className="shrink-0 text-neutral-400" />
            <input aria-label="Tìm bài hát" className="min-w-0 flex-1 bg-transparent outline-none" placeholder="Tìm theo tên hoặc lời…" value={query} onChange={(e) => set({ query: e.target.value })} />
          </label>
          {STATUSES.map((st) => {
            const Icon = STATUS_ICON[st]
            return <IconButton key={st} icon={Icon} size={14} className="ib-mini" active={only === st} align="right" tip={{ title: `Chỉ hiện: ${STATUS_LABEL[st]}`, hint: only === st ? 'Bấm lại để hiện tất cả' : undefined }} onClick={() => setOnly(only === st ? null : st)} />
          })}
        </div>
      )}
      {songs.length === 0 && (
        <div className="grid place-items-center gap-2 py-10 text-center text-neutral-500">
          <Music size={28} className="text-brand/50" />
          <p>Chưa có bài nào.<br />Bấm dấu + để bắt đầu sáng tác.</p>
        </div>
      )}
      {songs.length > 0 && shown.length === 0 && <p className="py-6 text-center text-neutral-500">Không có bài nào khớp.</p>}
      <ul className="space-y-1.5">
        {shown.map((s) => <Item key={s.id} song={s} text={texts.get(s.id) ?? ''} takes={counts.get(s.id) ?? 0} active={s.id === songId} onOpen={() => select(s.id)} />)}
      </ul>
    </div>
  )
}
