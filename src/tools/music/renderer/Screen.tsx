import { Globe, ListMusic, Music2 } from 'lucide-react'
import { useEffect } from 'react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { Controls } from './components/Controls'
import { Disc } from './components/Disc'
import { Dialogs } from './components/Dialogs'
import { usePlayer } from './player'
import { useMusic, type Tab } from './store'
import { Online } from './views/Online'
import { Playlists } from './views/Playlists'
import { Songs } from './views/Songs'

const TABS: HeaderTab[] = [
  { id: 'songs', label: 'Bài hát', hint: 'Thư viện nhạc của bạn', icon: Music2 },
  { id: 'playlists', label: 'Playlist', hint: 'Danh sách phát tự xếp', icon: ListMusic },
  { id: 'online', label: 'Tìm nhạc', hint: 'Tìm trên mạng và lưu lại', icon: Globe }
]

export function Screen() {
  const tab = useMusic((s) => s.tab)
  const current = usePlayer((s) => s.current)
  // Other mini apps may have gained or lost songs since last time.
  useEffect(() => void useMusic.getState().reload(), [])
  return (
    <>
      <AppHeader tabs={TABS} current={tab} onSelect={(id) => useMusic.getState().set({ tab: id as Tab })} />
      <div className="sheet lounge-sheet scroll mx-auto min-h-0 w-full max-w-[920px] space-y-2.5 text-[13px]">
        {tab === 'songs' ? <Songs /> : tab === 'playlists' ? <Playlists /> : <Online />}
      </div>
      <div className="card lounge mx-auto w-full max-w-[920px] shrink-0 space-y-1 px-3 py-2.5">
        <div className="flex items-center gap-3">
          <Disc className="size-12" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">{current ? current.title : 'Chưa phát bài nào'}</p>
            <p className="truncate text-[11px] text-[#5d7f9c]">{current?.artist || 'Chọn một bài rồi ngả lưng một chút'}</p>
          </div>
        </div>
        <Controls />
      </div>
      <Dialogs />
    </>
  )
}
