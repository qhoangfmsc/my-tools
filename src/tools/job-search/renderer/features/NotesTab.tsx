import { Check, Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { LIMITS, type Note } from '../../shared/types'
import { Delete } from '../../../../core/renderer/components/ui/Delete'
import { Action } from '../../../../core/renderer/components/ui/Action'
import { PAGE } from '../components/ui'
import { useJobSearch } from '../store'

function Item({ note }: { note: Note }) {
  const s = useJobSearch()
  const [content, setContent] = useState(note.content)
  const changed = content.trim() !== note.content
  const busy = !!s.pending[`note:${note.id}`]
  const post = s.posts.find((p) => p.id === note.postId)
  return (
    <div className="panel">
      <div className="flex items-center justify-between text-[11px] text-neutral-500">
        {new Date(note.createdAt).toLocaleDateString('vi-VN')}
        {post && <span className="mr-auto ml-2 truncate font-semibold text-brand">{post.title}{post.company && ` – ${post.company}`}</span>}
        <Delete onConfirm={() => s.deleteNote(note.id)} />
      </div>
      <textarea aria-label="Nội dung ghi chép" rows={Math.min(14, content.split('\n').length + 1)} maxLength={LIMITS.cvText} className="field w-full resize-y leading-relaxed" value={content} onChange={(e) => setContent(e.target.value)} />
      {changed
        ? <Action icon={Check} disabled={!content.trim()} onClick={() => s.saveNote(note.id, content.trim())}>Lưu thay đổi</Action>
        : <Action soft icon={Sparkles} busy={busy} onClick={() => s.noteToQuestions(note.id)}>{busy ? 'Đang soạn…' : 'Tạo câu hỏi ôn từ ghi chép này'}</Action>}
    </div>
  )
}

export function NotesTab() {
  const s = useJobSearch()
  const [content, setContent] = useState('')
  const add = async () => {
    if (await s.saveNote(null, content.trim())) setContent('')
  }
  return (
    <div className={PAGE}>
      <h1>Ghi chép</h1>
      <div className="panel">
        <textarea aria-label="Ghi chép mới" rows={4} maxLength={LIMITS.cvText} className="field w-full resize-y leading-relaxed"
          placeholder="Feedback, câu bị hỏi, chỗ trả lời chưa tốt, điều cần nhớ cho vòng sau…" value={content} onChange={(e) => setContent(e.target.value)} />
        <div className="flex flex-wrap items-center gap-2">
          <Action icon={Plus} busy={s.pending['save:new']} disabled={!content.trim()} onClick={add}>Lưu</Action>
          <span className="text-[12px] text-neutral-500">App sẽ tính đến ghi chép khi phân tích JD và soạn câu hỏi.</span>
        </div>
      </div>
      {s.notes.map((note) => <Item key={note.id} note={note} />)}
    </div>
  )
}
