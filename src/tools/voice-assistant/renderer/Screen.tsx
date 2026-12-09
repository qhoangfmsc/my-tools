import { AudioLines, History, Settings2 } from 'lucide-react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { useCore } from '../../../core/renderer/store'
import { Conversation } from './features/chat/Conversation'
import { SelectionLookup } from './features/lookup/SelectionLookup'
import { ChatHeader } from './features/overlay/ChatHeader'
import { Dock } from './features/overlay/Dock'
import { Sessions } from './features/sessions/Sessions'
import { SettingsView } from './features/settings/SettingsView'
import { useVoice, type View } from './store'

const TABS: (HeaderTab & { id: View })[] = [
  { id: 'live', label: 'Trò chuyện', hint: 'Nghe và gợi ý câu đáp', icon: AudioLines },
  { id: 'sessions', label: 'Lịch sử', hint: 'Mở lại hoặc tạo cuộc trò chuyện', icon: History },
  { id: 'settings', label: 'Cài đặt', hint: 'Micro, nhận dạng, phím tắt, tình trạng hệ thống', icon: Settings2 }
]

export function Screen() {
  const { view, setView } = useVoice()
  const wide = useCore((s) => s.settings.windowMode === 'window')
  // The large window always has the history on the left so there is no History tab.
  const tabs = wide ? TABS.filter((t) => t.id !== 'sessions') : TABS
  const current = wide && view === 'sessions' ? 'live' : view
  return (
    <>
      <AppHeader tabs={tabs} current={current} onSelect={(id) => setView(id as View)} />
      <div className="flex min-h-0 flex-1 gap-2">
        {wide && (
          <aside className="flex w-72 shrink-0 flex-col">
            <Sessions />
          </aside>
        )}
        <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${wide ? 'mx-auto max-w-[920px]' : ''}`}>
          {/* The large window already has the history on the left. */}
          {(view === 'live' || (wide && view === 'sessions')) && (
            <section className="card flex min-h-0 flex-1 flex-col">
              <ChatHeader />
              <Conversation />
              <Dock />
            </section>
          )}
          {!wide && view === 'sessions' && <Sessions />}
          {view === 'settings' && <SettingsView />}
        </div>
      </div>
      <SelectionLookup />
    </>
  )
}
