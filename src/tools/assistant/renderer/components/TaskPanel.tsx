import { ChevronDown, Circle, CircleCheck, ListTodo, LoaderCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { taskList } from '../../shared/tasks'
import type { Message } from '../../shared/types'

/**
 * Claude's to-do list for longer work, as in the terminal: what is done, what it is on now, what is left. Shown while work is
 * left or Claude is still answering; the header folds it.
 */
export function TaskPanel({ messages, busy }: { messages: Message[]; busy: boolean }) {
  const [folded, setFolded] = useState(false)
  const tasks = useMemo(() => taskList(messages), [messages])
  const done = tasks.filter((t) => t.status === 'completed').length
  if (!tasks.length || (!busy && done === tasks.length)) return null
  return (
    <div className="mx-2 mb-1.5 shrink-0 rounded-2xl border border-black/[0.07] bg-white/80 text-[12.5px]">
      <button type="button" onClick={() => setFolded(!folded)} aria-expanded={!folded}
        className="flex w-full cursor-pointer items-center gap-1.5 px-3 py-1.5 text-left font-medium text-neutral-600">
        <ListTodo size={14} className="text-brand" />
        <span className="flex-1">Việc cần làm · {done}/{tasks.length}</span>
        <ChevronDown size={14} className={`text-neutral-400 transition ${folded ? '-rotate-90' : ''}`} />
      </button>
      {!folded && (
        <ul className="scroll max-h-40 space-y-0.5 overflow-y-auto px-3 pb-2">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-start gap-1.5">
              {task.status === 'completed' ? <CircleCheck size={14} className="mt-px shrink-0 text-leaf" />
                : task.status === 'in_progress' ? <LoaderCircle size={14} className="mt-px shrink-0 animate-spin text-brand" />
                  : <Circle size={14} className="mt-px shrink-0 text-neutral-300" />}
              <span className={task.status === 'completed' ? 'text-neutral-400 line-through' : task.status === 'in_progress' ? 'font-medium text-ink' : 'text-neutral-600'}>
                {task.subject}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
