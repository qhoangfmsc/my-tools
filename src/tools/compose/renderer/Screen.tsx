import { Mic, Music, Square } from 'lucide-react'
import { useEffect } from 'react'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { useCore } from '../../../core/renderer/store'
import { songName } from '../shared/text'
import { SongList } from './components/SongList'
import { SongView } from './components/SongView'
import { useCompose } from './store'

const TABS: HeaderTab[] = [{ id: 'songs', label: 'Sáng tác', hint: 'Lời bài hát, nhạc nền, đổi tone và ghi âm từng câu', icon: Music }]

/** Recording while not standing on that song (went back to the list or opened another song): it must still be visible and stoppable. */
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
      <IconButton icon={Square} size={13} className="ib-mini ib-dark !bg-rose-600 [&_svg]:fill-current" align="right" tip={{ title: 'Dừng ghi', hint: 'Lưu bản ghi vào câu đang hát' }} onClick={() => void stopRecording()} />
    </div>
  )
}

export function Screen() {
  const wide = useCore((s) => s.settings.windowMode === 'window')
  const song = useCompose((s) => s.songs.find((x) => x.id === s.songId))
  // If no song is open always show the list (nothing else to choose).
  const showList = useCompose((s) => s.listOpen || !s.songId)
  // ⌘N: new song, from anywhere in the tool.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        void useCompose.getState().create()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <>
      <AppHeader tabs={TABS} current="songs" onSelect={() => {}} />
      <RecordingBar />
      {wide ? (
        // Large window: the list on the left (can hide), the song being composed on the right.
        <div className="flex min-h-0 flex-1 gap-2">
          {showList && <div className="flex w-[300px] shrink-0 flex-col"><SongList /></div>}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {song ? <SongView key={song.id} song={song} /> : (
              <div className="sheet grid place-items-center text-center text-neutral-500">
                <div className="grid justify-items-center gap-2"><Music size={30} className="text-brand/50" /><p>Chọn một bài ở bên trái,<br />hoặc bấm dấu + để sáng tác.</p></div>
              </div>
            )}
          </div>
        </div>
      ) : (
        // Narrow overlay: one screen at a time.
        <div className="flex min-h-0 flex-1 flex-col">{song ? <SongView key={song.id} song={song} /> : <SongList />}</div>
      )}
    </>
  )
}
