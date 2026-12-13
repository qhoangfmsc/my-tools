import { History, SquarePen, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { useCore } from '../../../core/renderer/store'
import { assistant } from '../info'
import { ChatList } from './components/ChatList'
import { Composer } from './components/Composer'
import { Conversation } from './components/Conversation'
import { Handoff, RemoteBanner } from './components/Handoff'
import { WaitingRuns } from './components/Retry'
import { useAssistant } from './store'

/**
 * The chat itself: a top bar (chat name, history, new chat, extra buttons), then the conversation and the message box,
 * or the chat history in place of the conversation. Shared by the side panel and the app's narrow screen.
 */
export function ChatPane({ extra, autoFocus }: { extra?: ReactNode; autoFocus?: boolean }) {
  const title = useAssistant((s) => s.chats.find((c) => c.id === s.chatId)?.title ?? 'Cuộc trò chuyện mới')
  const history = useAssistant((s) => s.history)
  // Claude waiting on an answer in another chat: a dot on the history button.
  const waiting = useAssistant((s) => s.permissions.some((p) => p.chatId !== s.chatId))
  const { open, setHistory } = useAssistant()
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <header className="drag flex h-12 shrink-0 items-center gap-1 border-b border-black/[0.06] px-2">
        <p className="min-w-0 flex-1 truncate px-1.5 text-[14px] font-semibold">{history ? 'Lịch sử trò chuyện' : title}</p>
        <span className="relative">
          <IconButton icon={History} size={15} className="ib-mini ib-plain shadow-none" side="bottom" align="right" active={history}
            tip={{ title: history ? 'Về cuộc trò chuyện' : 'Lịch sử trò chuyện', hint: 'Mở lại cuộc cũ, tìm, ghim, đổi tên, xoá' }} onClick={() => setHistory(!history)} />
          {waiting && <span className="absolute top-0.5 right-0.5 size-2 rounded-full bg-brand" />}
        </span>
        <IconButton icon={SquarePen} size={15} className="ib-mini ib-plain shadow-none" side="bottom" align="right"
          tip={{ title: 'Cuộc trò chuyện mới' }} onClick={() => void open(null)} />
        {!history && <Handoff />}
        {extra}
      </header>
      {!history && <RemoteBanner />}
      {history ? (
        <div className="flex min-h-0 flex-1 flex-col p-2 [&>.sheet]:shadow-none">
          <ChatList />
        </div>
      ) : (
        <>
          <Conversation />
          <WaitingRuns />
          <Composer autoFocus={autoFocus} />
        </>
      )}
    </div>
  )
}

/** The side panel on every screen (`ToolInfo.panel`). */
export function Panel() {
  return (
    <ChatPane autoFocus extra={
      <IconButton icon={X} size={16} className="ib-mini ib-plain shadow-none" side="bottom" align="right"
        tip={{ title: 'Đóng khung chat', keys: `CommandOrControl+${assistant.panel!.key.toUpperCase()}` }}
        onClick={() => void useCore.getState().togglePanel(assistant.id)} />
    } />
  )
}
