import { ChevronRight, FilePen, FilePlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { diffStats } from '../../shared/diff'
import { baseName } from '../../shared/rules'
import type { Change, Message } from '../../shared/types'
import { ChangeView } from './ChangeView'

interface FileChange {
  path: string
  /** Every edit made to the file in this reply, in order. */
  change: Change
  added: number
  removed: number
  /** The file did not exist before this reply (its first write had nothing to replace). */
  created: boolean
}

/** The files a reply changed (successful edits only), one entry per file with its edits gathered. */
function filesOf(message: Message): FileChange[] {
  const files = new Map<string, FileChange>()
  for (const block of message.blocks) {
    if (block.type !== 'tool' || block.status !== 'done' || !block.change) continue
    const { path, edits } = block.change
    const stats = diffStats(block.change)
    const file = files.get(path)
    if (file) {
      file.change = { path, edits: [...file.change.edits, ...edits] }
      file.added += stats.added
      file.removed += stats.removed
    } else {
      const created = block.name === 'Write' && edits.every((e) => !e.old)
      files.set(path, { path, change: { path, edits }, ...stats, created })
    }
  }
  return [...files.values()]
}

/** One changed file: name, folder, +/−; a click shows all its edits. */
function FileRow({ file }: { file: FileChange }) {
  const [open, setOpen] = useState(false)
  const Icon = file.created ? FilePlus : FilePen
  const folder = file.path.slice(0, file.path.length - baseName(file.path).length).replace(/[\\/]$/, '')
  return (
    <li className="border-t border-black/[0.06] first:border-t-0">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex w-full min-w-0 cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left hover:bg-white/60">
        <Icon size={14} className={`shrink-0 ${file.created ? 'text-leaf' : 'text-neutral-500'}`} />
        <span className="shrink-0 font-medium">{baseName(file.path)}</span>
        <span className="min-w-0 flex-1 truncate text-[11px] text-neutral-400" title={file.path}>{folder}</span>
        <span className="shrink-0 font-mono text-[11px]">
          {file.added > 0 && <span className="text-leaf">+{file.added}</span>}{' '}
          {file.removed > 0 && <span className="text-rose-600">−{file.removed}</span>}
        </span>
        <ChevronRight size={13} className={`shrink-0 text-neutral-400 transition ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && <div className="border-t border-black/[0.06]"><ChangeView change={file.change} /></div>}
    </li>
  )
}

/** Under a finished reply: the files Claude changed, with lines added and removed in all; each opens to its diff. */
export function ChangeSummary({ message }: { message: Message }) {
  const files = useMemo(() => filesOf(message), [message])
  if (message.status === 'streaming' || !files.length) return null
  const added = files.reduce((n, f) => n + f.added, 0)
  const removed = files.reduce((n, f) => n + f.removed, 0)
  return (
    <div className="rounded-xl border border-black/[0.07] bg-mist/60 text-[13px]">
      <p className="flex items-center gap-2 border-b border-black/[0.06] px-2.5 py-1.5 font-medium">
        <span className="flex-1">Đã sửa {files.length} file</span>
        <span className="font-mono text-[11px] font-normal">
          <span className="text-leaf">+{added}</span> <span className="text-rose-600">−{removed}</span>
        </span>
      </p>
      <ul>{files.map((file) => <FileRow key={file.path} file={file} />)}</ul>
    </div>
  )
}
