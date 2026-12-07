import { BookMarked, Trash2, X } from 'lucide-react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { useCompose } from '../store'
import { Chip } from './Suggest'

/** Tab bên phải giữ các lần tra vần gần đây để vừa nhìn vừa sáng tác; mở bằng icon hoặc phím H, bấm một từ để chép. */
export function RhymeBoard() {
  const { rhymes, forgetRhyme, clearRhymes, toggleRhymes } = useCompose()
  return (
    <aside aria-label="Vần đã tra" className="sheet flex min-h-0 flex-1 flex-col gap-2 !p-3 text-[13px]">
      <div className="flex items-center gap-1.5">
        <BookMarked size={16} className="shrink-0 text-brand" />
        <h2 className="min-w-0 flex-1 truncate text-[14px] font-semibold">Vần đã tra</h2>
        {rhymes.length > 0 && <IconButton icon={Trash2} size={14} className="ib-mini ib-plain" align="right" tip={{ title: 'Xóa hết vần đã tra' }} onClick={clearRhymes} />}
        <IconButton icon={X} size={14} className="ib-mini ib-plain" align="right" tip={{ title: 'Đóng', keys: 'H' }} onClick={toggleRhymes} />
      </div>
      {rhymes.length === 0 ? (
        <p className="text-[12px] text-neutral-400">Tô đen chữ trong lời để tra vần. Kết quả được giữ ở đây, kể cả khi tắt app.</p>
      ) : (
        <ul className="scroll min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          {rhymes.map((note) => (
            <li key={note.selection} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate"><span className="font-semibold">{note.selection}</span> <span className="text-[12px] text-brand">{note.van.join(' · ')}</span></p>
                <IconButton icon={X} size={13} className="ib-mini ib-plain" align="right" tip={{ title: 'Bỏ khỏi danh sách' }} onClick={() => forgetRhyme(note.selection)} />
              </div>
              <div className="flex flex-wrap gap-1">{note.words.map((w) => <Chip key={w} text={w} />)}</div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
