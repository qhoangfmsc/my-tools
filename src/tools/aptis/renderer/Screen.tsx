import { ChartNoAxesColumn, ClipboardCheck, Library as LibraryIcon, Route, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { Quiz } from './components/Quiz'
import { stopSpeaking } from './speech'
import { useAptis, type Tab, type View } from './store'
import { Chapter } from './views/Chapter'
import { Daily } from './views/Daily'
import { Exam, Paper } from './views/Exam'
import { Home } from './views/Home'
import { Library } from './views/Library'
import { Path } from './views/Path'
import { Player } from './views/Player'
import { ProgressView } from './views/ProgressView'
import { Review } from './views/Review'
import { Talk } from './views/Talk'

const TABS: (HeaderTab & { id: Tab })[] = [
  { id: 'home', label: 'Học', hint: 'Ôn tập và học bài mới', icon: Sun },
  { id: 'path', label: 'Lộ trình', hint: 'Đã học gì, nội dung từng bài', icon: Route },
  { id: 'library', label: 'Kho học', hint: 'Mọi bài học và 3000 từ', icon: LibraryIcon },
  { id: 'exam', label: 'Luyện thi', hint: 'Đủ 5 phần Aptis', icon: ClipboardCheck },
  { id: 'progress', label: 'Tiến độ', hint: 'Phân tích điểm, chuỗi ngày', icon: ChartNoAxesColumn }
]
const PAGES = { home: Home, path: Path, library: Library, exam: Exam, progress: ProgressView }

/** Opening a new session (studying more) rebuilds from scratch. */
function DailyRound() {
  const session = useAptis((s) => s.progress.session)
  return session ? <Daily key={`${session.date}:${session.round}`} /> : null
}

function Content({ view }: { view: View }) {
  if (view.name === 'lesson') return <Player key={view.id} id={view.id} />
  if (view.name === 'daily') return <DailyRound />
  if (view.name === 'chapter') return <Chapter key={view.id} id={view.id} />
  if (view.name === 'review') return <Review />
  if (view.name === 'talk') return <Talk topic={view.topic} />
  return <Paper skill={view.skill} id={view.id} />
}

export function Screen() {
  const { tab, view, session, go } = useAptis()
  // Changing screens stops the reading aloud.
  useEffect(() => stopSpeaking, [tab, view, session?.key])
  const Page = PAGES[tab]
  return (
    <>
      <AppHeader tabs={TABS} current={tab} onSelect={(id) => go(id as Tab)} />
      <div className="flex min-h-0 flex-1 flex-col">
        {session ? <Quiz key={session.key} session={session} /> : view ? <Content view={view} /> : <Page />}
      </div>
    </>
  )
}
