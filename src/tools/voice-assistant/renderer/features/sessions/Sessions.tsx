import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import type { Session } from '../../../shared/types'
import { ToolMark } from '../../components/ToolMark'
import { IconButton } from '../../../../../core/renderer/components/ui/IconButton'
import { useVoice } from '../../store'

function Row({ session }: { session: Session }) {
  const { currentId, open, renameSession, removeSession } = useVoice()
  const [mode, setMode] = useState<'view' | 'rename' | 'delete'>('view')
  const [title, setTitle] = useState(session.title)
  const rename = () => {
    setMode('view')
    if (title.trim() && title !== session.title) void renameSession(session.id, title.trim())
  }
  return (
    <li className={`flex items-center gap-2 rounded-[20px] border p-2 ${currentId === session.id ? 'border-brand/30 bg-blush' : 'border-transparent bg-petal'}`}>
      <ToolMark size={36} />
      {mode === 'rename' ? (
        <input className="field min-w-0 flex-1" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onBlur={rename}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && rename()} />
      ) : (
        <button className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => open(session.id)}>
          <span className="block truncate text-[13px] font-medium">{session.title}</span>
          <span className="text-[10px] text-neutral-500">{mode === 'delete' ? 'Xóa hẳn cuộc trò chuyện này?' : new Date(session.updatedAt).toLocaleString('vi-VN')}</span>
        </button>
      )}
      {mode === 'delete' ? (
        <>
          <IconButton icon={Check} size={14} className="ib-mini text-rose-600" tip={{ title: 'Xóa hẳn' }} align="right" onClick={() => removeSession(session.id)} />
          <IconButton icon={X} size={14} className="ib-mini" tip={{ title: 'Giữ lại' }} align="right" onClick={() => setMode('view')} />
        </>
      ) : (
        <>
          <IconButton icon={Pencil} size={14} className="ib-mini" tip={{ title: 'Đổi tên' }} align="right" onClick={() => (setTitle(session.title), setMode('rename'))} />
          <IconButton icon={Trash2} size={14} className="ib-mini" tip={{ title: 'Xóa' }} align="right" onClick={() => setMode('delete')} />
        </>
      )}
    </li>
  )
}

export function Sessions() {
  const { sessions, newSession } = useVoice()
  return (
    <div className="sheet scroll">
      <div className="mb-3 flex items-center justify-between">
        <h1>Lịch sử</h1>
        <IconButton icon={Plus} className="ib-dark" align="right" side="bottom" tip={{ title: 'Cuộc trò chuyện mới' }} onClick={newSession} />
      </div>
      <ul className="space-y-2 pb-4">{sessions.map((s) => <Row key={s.id} session={s} />)}</ul>
    </div>
  )
}
