import { MessagesSquare } from 'lucide-react'
import { useState } from 'react'
import { ListItem, ListPanel } from '../../../../../core/renderer/components/ui/List'
import { fold } from '../../../../../core/shared/text'
import { useVoice } from '../../store'

export function Sessions() {
  const { sessions, currentId, open, newSession, renameSession, removeSession } = useVoice()
  const [query, setQuery] = useState('')
  const wanted = fold(query.trim())
  const shown = sessions.filter((s) => !wanted || fold(`${s.title}\n${s.preview}`).includes(wanted))
  return (
    <ListPanel title="Lịch sử" total={sessions.length} shown={shown.length}
      create={{ tip: { title: 'Cuộc trò chuyện mới' }, onClick: () => void newSession() }}
      search={{ label: 'Tìm cuộc trò chuyện', placeholder: 'Tìm theo tên/nội dung', value: query, onChange: setQuery }}
      empty={{ icon: MessagesSquare, text: <>Chưa có cuộc trò chuyện.<br />Bấm dấu + để bắt đầu.</> }}>
      {shown.map((s) => (
        <ListItem key={s.id} title={s.title} preview={s.preview || 'Chưa có nội dung'} date={s.updatedAt} active={s.id === currentId}
          onOpen={() => void open(s.id)} onRename={(title) => void renameSession(s.id, title)}
          remove={{ label: 'Xóa cuộc trò chuyện', onConfirm: () => void removeSession(s.id) }} />
      ))}
    </ListPanel>
  )
}
