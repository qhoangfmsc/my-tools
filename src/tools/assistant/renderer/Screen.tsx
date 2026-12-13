import { MessagesSquare, Settings2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { useCore } from '../../../core/renderer/store'
import { assistant } from '../info'
import { ChatList } from './components/ChatList'
import { Composer } from './components/Composer'
import { Conversation } from './components/Conversation'
import { Handoff, RemoteBanner } from './components/Handoff'
import { WaitingRuns } from './components/Retry'
import { ChatPane } from './Panel'
import { SettingsView } from './SettingsView'
import { useAssistant } from './store'

const TABS: HeaderTab[] = [
  { id: 'chats', label: 'Trò chuyện', hint: 'Mọi cuộc trò chuyện, cả ở khung chat bên phải', icon: MessagesSquare },
  { id: 'settings', label: 'Cài đặt', hint: 'Mô hình, công cụ, thư mục làm việc, MCP', icon: Settings2 }
]

/** Large window: the history on the left, the open chat on the right. */
function WideChats() {
  const title = useAssistant((s) => s.chats.find((c) => c.id === s.chatId)?.title ?? 'Cuộc trò chuyện mới')
  return (
    <div className="flex min-h-0 flex-1 gap-2">
      <div className="flex w-[300px] shrink-0 flex-col"><ChatList /></div>
      <div className="sheet relative flex min-h-0 min-w-0 flex-col !p-0">
        <div className="flex shrink-0 items-center gap-1 border-b border-black/[0.06] py-2 pr-2 pl-4">
          <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{title}</p>
          <Handoff />
        </div>
        <RemoteBanner />
        <div className="mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col">
          <Conversation />
          <WaitingRuns />
          <Composer autoFocus />
        </div>
      </div>
    </div>
  )
}

let handledAt = 0

export function Screen() {
  const [tab, setTab] = useState('chats')
  // A clicked "reply finished" notification opens that chat.
  const opened = useCore((s) => s.opened)
  useEffect(() => {
    if (opened?.toolId !== assistant.id || opened.at === handledAt) return
    handledAt = opened.at
    setTab('chats')
    void useAssistant.getState().open(opened.detail)
  }, [opened])
  const wide = useCore((s) => s.settings.windowMode === 'window')
  return (
    <>
      <AppHeader tabs={TABS} current={tab} onSelect={setTab} />
      {tab === 'settings' ? <SettingsView />
        : wide ? <WideChats />
          : <div className="sheet flex min-h-0 flex-col !p-0"><ChatPane autoFocus /></div>}
    </>
  )
}
