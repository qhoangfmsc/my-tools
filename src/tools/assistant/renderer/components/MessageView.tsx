import { Ban, Bot, Brain, Check, ChevronRight, CircleAlert, FileText, FilePen, FolderSearch, Globe, Info, ListTodo, LoaderCircle, Plug, Search, Sparkles, SquareTerminal, TextSearch } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { diffStats } from '../../shared/diff'
import { baseName, modelName, toolLabel } from '../../shared/rules'
import type { Block, Message, Usage } from '../../shared/types'
import { AnsiText } from './Ansi'
import { ChangeSummary } from './ChangeSummary'
import { ChangeView } from './ChangeView'
import { Markdown } from './Markdown'

const TOOL_ICONS: Record<string, typeof Globe> = {
  WebSearch: Search, WebFetch: Globe, Read: FileText, Glob: FolderSearch, Grep: TextSearch, Write: FilePen, Edit: FilePen, MultiEdit: FilePen,
  Bash: SquareTerminal, BashOutput: SquareTerminal, LS: FolderSearch, TodoWrite: ListTodo, Task: Bot, Agent: Bot, Skill: Sparkles
}

const STATUS = {
  running: [LoaderCircle, 'text-brand animate-spin', 'Đang chạy'],
  done: [Check, 'text-leaf', 'Xong'],
  error: [CircleAlert, 'text-rose-500', 'Lỗi'],
  denied: [Ban, 'text-neutral-400', 'Đã từ chối']
} as const

/** Tools whose work the user wants to watch: they open while running and close again when done. */
const WATCHED = new Set(['Edit', 'MultiEdit', 'Write', 'NotebookEdit', 'Bash'])

/** To-do list tools: their effect shows in the list above the message box, not as rows in the reply. */
const TASK_TOOLS = new Set(['TaskCreate', 'TaskUpdate', 'TaskList', 'TaskGet'])

/**
 * One tool call: what Claude used and on what. A file edit or a command opens by itself while it runs (the change in red and
 * green, the command in full) and folds once done; a click opens or folds it for good.
 */
function ToolRow({ block }: { block: Extract<Block, { type: 'tool' }> }) {
  const [picked, setPicked] = useState<boolean | null>(null)
  const Icon = TOOL_ICONS[block.name] ?? Plug
  const [StatusIcon, tint, label] = STATUS[block.status]
  const command = block.name === 'Bash' ? block.input : ''
  // A file tool's own reply ("updated successfully") says nothing the change does not; it shows only when it went wrong.
  const output = block.change && block.status === 'done' ? '' : block.output
  const detail = !!(block.change || command || output)
  const open = detail && (picked ?? (block.status === 'running' && WATCHED.has(block.name)))
  const stats = block.change && diffStats(block.change)
  return (
    <div className={`rounded-xl border bg-mist/60 text-[13px] transition-colors ${block.status === 'running' && open ? 'border-brand/30' : 'border-black/[0.07]'}`}>
      <button type="button" disabled={!detail} onClick={() => setPicked(!open)}
        className="flex w-full min-w-0 cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left disabled:cursor-default">
        <Icon size={14} className="shrink-0 text-neutral-500" />
        <span className="shrink-0 font-medium">{toolLabel(block.name)}</span>
        <span className="min-w-0 flex-1 truncate text-neutral-500" title={block.input}>{block.change ? baseName(block.change.path) : block.input}</span>
        {stats && (
          <span className="shrink-0 font-mono text-[11px]">
            {stats.added > 0 && <span className="text-leaf">+{stats.added}</span>}{' '}
            {stats.removed > 0 && <span className="text-rose-600">−{stats.removed}</span>}
          </span>
        )}
        <StatusIcon size={14} aria-label={label} className={`shrink-0 ${tint}`} />
        {detail && <ChevronRight size={13} className={`shrink-0 text-neutral-400 transition ${open ? 'rotate-90' : ''}`} />}
      </button>
      {open && (
        <div className="border-t border-black/[0.06]">
          {block.change && (
            <>
              <p className="truncate px-2.5 pt-1 text-[11px] text-neutral-400" title={block.change.path}>{block.change.path}</p>
              <ChangeView change={block.change} />
            </>
          )}
          {command && <pre className="px-2.5 py-1.5 font-mono text-[12px] whitespace-pre-wrap break-all text-ink select-text">$ {command}</pre>}
          {output && (
            <pre className={`scroll max-h-48 overflow-auto px-2.5 py-1.5 font-mono text-[12px] whitespace-pre-wrap text-neutral-600 select-text ${command || block.change ? 'border-t border-black/[0.06]' : ''}`}><AnsiText text={output} /></pre>
          )}
          {block.status === 'running' && !output && (
            <p className="flex items-center gap-1.5 px-2.5 pb-1.5 text-[11px] text-neutral-400"><LoaderCircle size={11} className="animate-spin" />Đang chạy…</p>
          )}
        </div>
      )}
    </div>
  )
}

/** Claude's reasoning: open while it is being written, folded once Claude moves on; a click opens or folds it. */
function ThinkingRow({ text, live }: { text: string; live: boolean }) {
  const [picked, setPicked] = useState<boolean | null>(null)
  const open = picked ?? live
  return (
    <div className="text-[13px]">
      <button type="button" onClick={() => setPicked(!open)} className="flex cursor-pointer items-center gap-1.5 text-neutral-500 hover:text-ink">
        <Brain size={14} className={live ? 'animate-pulse text-brand' : ''} />
        <span>{live ? 'Đang suy nghĩ…' : 'Đã suy nghĩ'}</span>
        <ChevronRight size={13} className={`transition ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && (
        <p className="scroll mt-1 max-h-60 overflow-y-auto border-l-2 border-black/10 pl-3 text-[12.5px] whitespace-pre-wrap text-neutral-500 italic select-text">{text}</p>
      )}
    </div>
  )
}

/** A line from the CLI itself: context compacted, a command's output (`/cost`). */
function NoticeRow({ text }: { text: string }) {
  return (
    <div className="flex gap-2 rounded-xl bg-mist/70 px-2.5 py-1.5 text-[12px] text-neutral-600">
      <Info size={13} className="mt-0.5 shrink-0 text-neutral-400" />
      <p className="min-w-0 flex-1 whitespace-pre-wrap break-words select-text"><AnsiText text={text} /></p>
    </div>
  )
}

const tokenCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k` : String(n))

/** "Sonnet 5.5 · 1.2k token · ≈ $0.004" under a finished reply. */
function footer(model: string, usage: Usage | null): string {
  const parts = [modelName(model)]
  if (usage?.output) parts.push(`${tokenCount(usage.output)} token`)
  if (usage?.cost) parts.push(`≈ $${usage.cost < 0.01 ? usage.cost.toFixed(4) : usage.cost.toFixed(2)}`)
  return parts.join(' · ')
}

function UserMessage({ message }: { message: Message }) {
  const pictures = message.blocks.filter((b) => b.type === 'image')
  const files = message.blocks.filter((b) => b.type === 'file')
  const text = message.blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n')
  return (
    <div className="flex flex-col items-end gap-1 pl-10">
      {pictures.length > 0 && (
        <div className="flex flex-wrap justify-end gap-1">
          {pictures.map((p, i) => <img key={i} src={p.thumb} alt="Ảnh đã gửi" className="max-h-32 rounded-xl border border-black/5 object-cover" />)}
        </div>
      )}
      {files.map((f) => (
        <span key={f.path} title={f.path} className="flex max-w-full items-center gap-1.5 rounded-full bg-blush px-2.5 py-1 text-[11px] text-brand">
          <FileText size={12} className="shrink-0" /><span className="truncate">{baseName(f.path)}</span>
        </span>
      ))}
      {text && <p className="rounded-[18px] rounded-br-[6px] bg-petal px-3 py-2 whitespace-pre-wrap break-words select-text">{text}</p>}
    </div>
  )
}

function AssistantMessage({ message, after }: { message: Message; after?: ReactNode }) {
  const waiting = message.status === 'streaming' && !message.blocks.length
  return (
    <div className="space-y-2">
      {message.blocks.map((block, i) => (
        block.type === 'text' ? <Markdown key={i} text={block.text} />
          : block.type === 'tool' ? (TASK_TOOLS.has(block.name) ? null : <ToolRow key={block.id} block={block} />)
            : block.type === 'thinking' ? <ThinkingRow key={i} text={block.text} live={message.status === 'streaming' && i === message.blocks.length - 1} />
              : block.type === 'notice' ? <NoticeRow key={i} text={block.text} />
                : null
      ))}
      {waiting && <p className="flex items-center gap-2 text-neutral-400"><LoaderCircle size={14} className="animate-spin" />Đang nghĩ…</p>}
      {after}
      <ChangeSummary message={message} />
      {message.status === 'error' && <p className="rounded-xl bg-rose-50 px-3 py-2 text-[12px] text-rose-700 select-text">{message.error ?? 'Có lỗi'}</p>}
      {message.status === 'cancelled' && <p className="text-[11px] text-neutral-400">Đã dừng</p>}
      {message.status === 'done' && message.model && (
        <p className="text-[10px] text-neutral-400" title={message.usage?.cost ? 'Tính theo giá API; dùng gói Claude thì không tốn thêm tiền' : undefined}>{footer(message.model, message.usage)}</p>
      )}
    </div>
  )
}

/** A message in the conversation; `after` (permission questions) sits under the reply being written. */
export function MessageView({ message, after }: { message: Message; after?: ReactNode }) {
  return message.role === 'user' ? <UserMessage message={message} /> : <AssistantMessage message={message} after={after} />
}
