import { LoaderCircle, MessagesSquare, ShieldQuestion } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ListItem, ListPanel } from '../../../../core/renderer/components/ui/List'
import { Tooltip } from '../../../../core/renderer/components/ui/Tooltip'
import { fold } from '../../../../core/shared/text'
import { useAssistant } from '../store'

/** Every chat: search, open, pin, rename, delete. Used by the side panel's history and the app screen. */
export function ChatList() {
  const { chats, chatId, busy, permissions, open, pin, rename, remove } = useAssistant()
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const q = fold(query.trim())
    const found = chats.filter((c) => !q || fold(`${c.title}\n${c.preview}`).includes(q))
    return [...found.filter((c) => c.pinned), ...found.filter((c) => !c.pinned)]
  }, [chats, query])
  return (
    <ListPanel title="Cuộc trò chuyện" total={chats.length} shown={shown.length}
      create={{ tip: { title: 'Cuộc trò chuyện mới' }, onClick: () => void open(null) }}
      search={{ label: 'Tìm cuộc trò chuyện', placeholder: 'Tìm theo tên hoặc nội dung', value: query, onChange: setQuery }}
      empty={{ icon: MessagesSquare, text: 'Chưa có cuộc trò chuyện nào.' }}>
      {shown.map((chat) => (
        <ListItem key={chat.id} title={chat.title} preview={chat.preview || 'Chưa có tin nhắn'} date={chat.updatedAt} active={chat.id === chatId}
          onOpen={() => void open(chat.id)} pin={{ pinned: chat.pinned, onToggle: () => void pin(chat.id, !chat.pinned) }}
          onRename={(title) => void rename(chat.id, title)} remove={{ label: 'Xoá cuộc trò chuyện', onConfirm: () => void remove(chat.id) }}
          badges={<>
            {permissions.some((p) => p.chatId === chat.id) && (
              <Tooltip tip={{ title: 'Claude đang chờ bạn cho phép' }} align="right"><ShieldQuestion size={14} aria-label="Đang chờ cho phép" className="shrink-0 text-brand" /></Tooltip>
            )}
            {busy.includes(chat.id) && (
              <Tooltip tip={{ title: 'Claude đang trả lời' }} align="right"><LoaderCircle size={14} aria-label="Đang trả lời" className="shrink-0 animate-spin text-brand" /></Tooltip>
            )}
          </>} />
      ))}
    </ListPanel>
  )
}
