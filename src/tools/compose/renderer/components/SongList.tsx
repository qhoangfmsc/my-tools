import { CircleCheck, CirclePlay, FileAudio, Mic, Music, PanelLeftClose, PenLine, Rocket } from 'lucide-react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { useMemo, useState } from 'react'
import { useCore } from '../../../../core/renderer/store'
import { stripChords } from '../../shared/chords'
import { htmlToText, songName } from '../../shared/text'
import { ListItem, ListPanel } from '../../../../core/renderer/components/ui/List'
import { fold } from '../../../../core/shared/text'
import { STATUSES, type Song, type SongStatus } from '../../shared/types'
import { useCompose } from '../store'
import { Tooltip } from '../../../../core/renderer/components/ui/Tooltip'

const STATUS_ICON = { draft: PenLine, done: CircleCheck, published: Rocket } as const
export const STATUS_LABEL: Record<SongStatus, string> = { draft: 'Nháp', done: 'Hoàn thành', published: 'Xuất bản' }

function StatusIcon({ status }: { status: SongStatus }) {
  const Icon = STATUS_ICON[status]
  return (
    <Tooltip tip={{ title: `Trạng thái: ${STATUS_LABEL[status]}` }} align="right">
      <Icon size={14} aria-label={STATUS_LABEL[status]} className={`shrink-0 ${status === 'draft' ? 'text-neutral-400' : status === 'done' ? 'text-emerald-500' : 'text-brand'}`} />
    </Tooltip>
  )
}

function Item({ song, text, takes, active, onOpen, onPin, onDelete, deleting }: { song: Song; text: string; takes: number; active: boolean; onOpen: () => void; onPin: () => void; onDelete: () => void; deleting: boolean }) {
  // With a custom name the preview is the lyrics; with no name the first line served as the name, so preview from the next line.
  const lines = text.split('\n').filter(Boolean)
  const preview = (song.title.trim() ? lines : lines.slice(1)).join(' · ').slice(0, 100)
  return (
    <ListItem title={songName(song)} preview={preview || 'Chưa có lời'} date={song.createdAt} active={active} onOpen={onOpen}
      pin={{ pinned: song.pinned, onToggle: onPin }} remove={{ label: 'Xóa bài hát', onConfirm: onDelete, disabled: deleting }}
      badges={<>
        <StatusIcon status={song.status} />
        {song.mediaKind === 'file' && <Tooltip tip={{ title: 'Beat: File' }} align="right"><FileAudio size={14} aria-label="Beat: File" className="shrink-0 text-neutral-400" /></Tooltip>}
        {song.mediaKind === 'youtube' && <Tooltip tip={{ title: 'Beat: YouTube' }} align="right"><CirclePlay size={14} aria-label="Beat: YouTube" className="shrink-0 text-neutral-400" /></Tooltip>}
        {takes > 0 && <Tooltip tip={{ title: `${takes} đoạn ghi âm` }} align="right"><span aria-label={`${takes} đoạn ghi âm`} className="flex shrink-0 items-center gap-0.5 text-[11px] text-neutral-500"><Mic size={14} />{takes}</span></Tooltip>}
      </>} />
  )
}

/** The store of composed songs: search, open, create. */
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
    // Pinned songs on top; within a group the most recently edited first.
    // Newest created first (editing a song does not move it); pinned songs always on top.
    const byCreated = [...found].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return [...byCreated.filter((s) => s.pinned), ...byCreated.filter((s) => !s.pinned)]
  }, [songs, texts, query, only])

  return (
    <ListPanel title="Sáng tác" total={songs.length} shown={shown.length}
      create={{ tip: { title: 'Bài mới', hint: 'Bắt đầu một bài hát mới', keys: 'Command+N' }, onClick: () => void create(), busy: !!pending.create }}
      header={wide && songId && <IconButton icon={PanelLeftClose} size={16} className="ib-plain" align="right" tip={{ title: 'Ẩn danh sách', hint: 'Chỉ còn bài đang mở; mở lại bằng nút ở đầu bài' }} onClick={toggleList} />}
      search={{ label: 'Tìm bài hát', placeholder: 'Tìm theo tên/lyrics', value: query, onChange: (value) => set({ query: value }) }}
      filters={STATUSES.map((st) => (
        <IconButton key={st} icon={STATUS_ICON[st]} size={14} className="ib-mini" active={only === st} align="right" tip={{ title: `Chỉ hiện: ${STATUS_LABEL[st]}`, hint: only === st ? 'Bấm lại để hiện tất cả' : undefined }} onClick={() => setOnly(only === st ? null : st)} />
      ))}
      empty={{ icon: Music, text: <>Chưa có bài nào.<br />Bấm dấu + để bắt đầu sáng tác.</> }}>
      {shown.map((s) => <Item key={s.id} song={s} text={texts.get(s.id) ?? ''} takes={counts.get(s.id) ?? 0} active={s.id === songId} onOpen={() => select(s.id)} onPin={() => void save(s.id, { pinned: !s.pinned })} onDelete={() => void remove(s.id)} deleting={!!pending[`song:${s.id}`]} />)}
    </ListPanel>
  )
}
