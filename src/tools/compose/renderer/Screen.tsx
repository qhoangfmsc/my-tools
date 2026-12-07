import { Mic, Music, Square } from 'lucide-react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { useCore } from '../../../core/renderer/store'
import { songName } from '../shared/text'
import { SongList } from './components/SongList'
import { SongView } from './components/SongView'
import { useCompose } from './store'

const TABS: HeaderTab[] = [{ id: 'songs', label: 'Sáng tác', hint: 'Lời bài hát, nhạc nền, đổi tone và ghi âm từng đoạn', icon: Music }]

/** Đang ghi mà không đứng ở bài đó (đã về danh sách hoặc mở bài khác): vẫn phải thấy và dừng được. */
function RecordingBar() {
  const { recording, songs, songId, select, stopRecording } = useCompose()
  if (!recording || recording.songId === songId) return null
  const song = songs.find((s) => s.id === recording.songId)
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-rose-50 px-3 py-2 text-[12px] text-rose-900">
      <Mic size={14} className="shrink-0 animate-pulse" />
      <button type="button" className="min-w-0 flex-1 cursor-pointer truncate text-left" onClick={() => select(recording.songId)}>
        Đang ghi “{recording.label}”{song && ` · ${songName(song)}`}
      </button>
      <button type="button" className="btn !bg-rose-600 !py-1" onClick={() => void stopRecording()}><Square size={12} />Dừng</button>
    </div>
  )
}

export function Screen() {
  const wide = useCore((s) => s.settings.windowMode === 'window')
  const song = useCompose((s) => s.songs.find((x) => x.id === s.songId))
  return (
    <>
      <AppHeader tabs={TABS} current="songs" onSelect={() => {}} />
      <RecordingBar />
      {wide ? (
        // Cửa sổ lớn: danh sách bên trái, bài đang soạn bên phải.
        <div className="flex min-h-0 flex-1 gap-2">
          <div className="flex w-[300px] shrink-0 flex-col"><SongList /></div>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {song ? <SongView key={song.id} song={song} /> : (
              <div className="sheet grid place-items-center text-center text-neutral-500">
                <div className="grid justify-items-center gap-2"><Music size={30} className="text-brand/50" /><p>Chọn một bài ở bên trái,<br />hoặc bấm “Bài mới” để sáng tác.</p></div>
              </div>
            )}
          </div>
        </div>
      ) : (
        // Overlay hẹp: mỗi lúc một màn.
        <div className="flex min-h-0 flex-1 flex-col">{song ? <SongView key={song.id} song={song} /> : <SongList />}</div>
      )}
    </>
  )
}
