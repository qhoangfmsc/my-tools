import { MoonStar, UsersRound } from 'lucide-react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { useCore } from '../../../core/renderer/store'
import { DreamList } from './DreamList'
import { DreamView } from './DreamView'
import { People } from './People'
import { Reader } from './Reader'
import { useDream } from './store'

const TABS: HeaderTab[] = [
  { id: 'dreams', label: 'Giấc mơ', hint: 'Kể lại giấc mơ và xem thành truyện tranh động', icon: MoonStar },
  { id: 'people', label: 'Nhân vật', hint: 'Tạo ngoại hình cho bạn và những người hay gặp trong mơ', icon: UsersRound }
]

export function Screen() {
  const wide = useCore((s) => s.settings.windowMode === 'window')
  const dream = useDream((s) => s.dreams.find((d) => d.id === s.dreamId))
  const { tab, reading, openTab } = useDream()
  const view = dream && <DreamView key={dream.id} dream={dream} back={!wide} />
  return (
    <>
      <AppHeader tabs={TABS} current={tab} onSelect={(id) => openTab(id as 'dreams' | 'people')} />
      <div className="relative flex min-h-0 flex-1 gap-2">
        {tab === 'people' ? (
          <People />
        ) : wide ? (
          <>
            <div className="flex w-[300px] shrink-0 flex-col"><DreamList /></div>
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {view ?? (
                <div className="sheet grid place-items-center text-center text-neutral-500">
                  <div className="grid justify-items-center gap-2"><MoonStar size={30} className="text-brand/50" /><p>Chọn một giấc mơ ở bên trái,<br />hoặc bấm dấu + để ghi lại.</p></div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">{view ?? <DreamList />}</div>
        )}
        {reading && dream && <Reader dream={dream} from={reading} />}
      </div>
    </>
  )
}
