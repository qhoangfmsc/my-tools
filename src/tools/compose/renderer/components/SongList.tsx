import { CircleCheck, CirclePlay, FileAudio, LoaderCircle, Mic, Music, PanelLeftClose, PenLine, Pin, Plus, Rocket, Search } from 'lucide-react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { useMemo, useState } from 'react'
import { useCore } from '../../../../core/renderer/store'
import { stripChords } from '../../shared/chords'
import { formatStamp, htmlToText, songName } from '../../shared/text'
import { STATUSES, type Song, type SongStatus } from '../../shared/types'
import { useCompose } from '../store'
import { Delete } from './ui'
import { Tooltip } from '../../../../core/renderer/components/ui/Tooltip'

const STATUS_ICON = { draft: PenLine, done: CircleCheck, published: Rocket } as const
export const STATUS_LABEL: Record<SongStatus, string> = { draft: 'Nháp', done: 'Hoàn thành', published: 'Xuất bản' }

/** Bỏ dấu và hoa thường để tìm "dem" ra "Đêm". */
const fold = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')

function StatusIcon({ status }: { status: SongStatus }) {
  const Icon = STATUS_ICON[status]
  return (
    <Tooltip tip={{ title: `Trạng thái: ${STATUS_LABEL[status]}` }} align="right">
      <Icon size={14} aria-label={STATUS_LABEL[status]} className={`shrink-0 ${status === 'draft' ? 'text-neutral-400' : status === 'done' ? 'text-emerald-500' : 'text-brand'}`} />
    </Tooltip>
  )
}

function Item({ song, text, takes, active, onOpen, onPin, onDelete, deleting }: { song: Song; text: string; takes: number; active: boolean; onOpen: () => void; onPin: () => void; onDelete: () => void; deleting: boolean }) {
  // Có tên riêng thì xem trước là lời; chưa có tên thì dòng đầu đã làm tên, xem trước từ dòng sau.
  const lines = text.split('\n').filter(Boolean)
  const preview = (song.title.trim() ? lines : lines.slice(1)).join(' · ').slice(0, 100)
  return (
    <li aria-current={active} onClick={onOpen}
      className={`cursor-pointer rounded-[18px] p-3 text-left transition ${active ? 'bg-blush' : 'bg-petal hover:bg-blush'}`}>
      <div className="flex items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{songName(song)}</span>
        <StatusIcon status={song.status} />
        {song.mediaKind === 'file' && <Tooltip tip={{ title: 'Beat: File' }} align="right"><FileAudio size={14} aria-label="Beat: File" className="shrink-0 text-neutral-400" /></Tooltip>}
        {song.mediaKind === 'youtube' && <Tooltip tip={{ title: 'Beat: YouTube' }} align="right"><CirclePlay size={14} aria-label="Beat: YouTube" className="shrink-0 text-neutral-400" /></Tooltip>}
        {takes > 0 && <Tooltip tip={{ title: `${takes} đoạn ghi âm` }} align="right"><span aria-label={`${takes} đoạn ghi âm`} className="flex shrink-0 items-center gap-0.5 text-[11px] text-neutral-500"><Mic size={14} />{takes}</span></Tooltip>}
        {/* Ghim và xóa nằm cùng hàng với các icon nhỏ, nút bình thường, không nổi. */}
        <span className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Tooltip tip={{ title: song.pinned ? 'Bỏ ghim' : 'Ghim' }} align="right">
            <button type="button" aria-label={song.pinned ? 'Bỏ ghim' : 'Ghim'} onClick={onPin}
              className={`cursor-pointer rounded-full p-0 hover:text-brand ${song.pinned ? 'text-brand' : 'text-neutral-400'}`}>
              <Pin size={14} className={song.pinned ? 'fill-current' : ''} />
            </button>
          </Tooltip>
          <Tooltip tip={{ title: 'Nhấn 2 lần để xóa' }} align="right">
            <Delete compact label="Xóa bài hát" disabled={deleting} onConfirm={onDelete} />
          </Tooltip>
        </span>
      </div>
      <span className="mt-0.5 block truncate text-[11px] text-neutral-500">{preview || 'Chưa có lời'}</span>
      <span className="mt-1 block text-[10px] text-neutral-400">{formatStamp(new Date(song.createdAt))}</span>
    </li>
  )
}

/** Kho các bài đã sáng tác: tìm, mở, tạo mới. */
export function SongList() {
  const { songs, takes, songId, query, pending, select, set, create, toggleList, save, remove } = useCompose()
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
    // Mới tạo nhất lên trước (sửa bài không làm đổi chỗ); bài ghim luôn ở đầu.
    const byCreated = [...found].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return [...byCreated.filter((s) => s.pinned), ...byCreated.filter((s) => !s.pinned)]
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
            <input aria-label="Tìm bài hát" className="min-w-0 flex-1 bg-transparent outline-none" placeholder="Tìm theo tên/lyrics" value={query} onChange={(e) => set({ query: e.target.value })} />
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
        {shown.map((s) => <Item key={s.id} song={s} text={texts.get(s.id) ?? ''} takes={counts.get(s.id) ?? 0} active={s.id === songId} onOpen={() => select(s.id)} onPin={() => void save(s.id, { pinned: !s.pinned })} onDelete={() => void remove(s.id)} deleting={!!pending[`song:${s.id}`]} />)}
      </ul>
    </div>
  )
}
