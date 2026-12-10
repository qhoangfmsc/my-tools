import { Clock, X } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { Tooltip } from '../../../../core/renderer/components/ui/Tooltip'
import type { Command, Message } from '../../shared/types'
import { useAssistant } from '../store'

/** Listed ahead of the CLI's own: `/clear` the app answers itself; `/cost` works in the CLI but is missing from its list. */
const APP_COMMANDS: Command[] = [
  { name: 'clear', description: 'Bắt đầu cuộc trò chuyện mới (cuộc này vẫn ở lịch sử)', hint: '' },
  { name: 'cost', description: 'Xem đã dùng bao nhiêu: hạn mức gói Claude hoặc chi phí API', hint: '' }
]

const NO_MESSAGES: Message[] = []

/** The commands matching `/word` typed at the start of the box (no space yet); empty when the box holds anything else. */
export function useSlashMatches(text: string): Command[] {
  const typing = /^\/(\S*)$/.exec(text)
  const coding = useAssistant((s) => !!(s.chats.find((c) => c.id === s.chatId)?.focus ?? s.newFocus))
  const list = useAssistant((s) => s.commands[coding ? 'code' : 'chat'])
  const loadCommands = useAssistant((s) => s.loadCommands)
  useEffect(() => {
    if (typing) void loadCommands()
  }, [!!typing, coding, loadCommands])
  return useMemo(() => {
    if (!typing) return []
    const word = typing[1]!.toLowerCase()
    const all = [...APP_COMMANDS, ...(list ?? []).filter((c) => !APP_COMMANDS.some((a) => a.name === c.name))]
    const starts = all.filter((c) => c.name.toLowerCase().startsWith(word))
    const contains = all.filter((c) => !starts.includes(c) && c.name.toLowerCase().includes(word))
    return [...starts, ...contains].slice(0, 50)
  }, [typing?.[1], list])
}

/** The list of slash commands above the box, like the terminal's: ↑↓ to move, Enter or Tab to pick, Esc to close. */
export function SlashMenu({ matches, index, onPick }: { matches: Command[]; index: number; onPick: (command: Command) => void }) {
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    list.current?.children[index]?.scrollIntoView({ block: 'nearest' })
  }, [index])
  const loading = useAssistant((s) => !Object.values(s.commands).some((c) => c?.length))
  return (
    <ul ref={list} role="listbox" aria-label="Lệnh" className="scroll absolute bottom-full left-0 z-50 mb-2 max-h-64 w-full overflow-y-auto rounded-[18px] border border-black/5 bg-white p-1 shadow-[0_12px_32px_rgb(0_0_0/0.18)]">
      {matches.map((command, i) => (
        <li key={command.name} role="option" aria-selected={i === index}>
          <button type="button" onMouseDown={(e) => (e.preventDefault(), onPick(command))}
            className={`flex w-full cursor-pointer items-baseline gap-2 rounded-[14px] px-2.5 py-1.5 text-left ${i === index ? 'bg-mist' : 'hover:bg-mist/60'}`}>
            <span className="shrink-0 font-mono text-[12.5px] font-medium text-brand">/{command.name}</span>
            {command.hint && <span className="shrink-0 font-mono text-[11px] text-neutral-400">{command.hint}</span>}
            <span className="min-w-0 flex-1 truncate text-[11.5px] text-neutral-500" title={command.description}>{command.description}</span>
          </button>
        </li>
      ))}
      {!matches.length && <li className="px-2.5 py-1.5 text-[12px] text-neutral-400">{loading ? 'Đang tải danh sách lệnh…' : 'Không có lệnh nào khớp'}</li>}
    </ul>
  )
}

const tokens = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n))

/** How full the conversation's context is (from the latest reply), as a small ring by the mode button; the tip adds the chat's cost. */
export function ContextMeter() {
  const list = useAssistant((s) => (s.chatId ? s.messages[s.chatId] : undefined) ?? NO_MESSAGES)
  const usage = list.findLast((m) => m.usage?.window)?.usage
  if (!usage) return null
  const cost = list.reduce((sum, m) => sum + (m.usage?.cost ?? 0), 0)
  const share = Math.min(1, usage.context / usage.window)
  const tint = share > 0.8 ? 'text-rose-500' : share > 0.5 ? 'text-amber-500' : 'text-leaf'
  return (
    <Tooltip side="top" align="right" tip={{
      title: `Ngữ cảnh đã dùng ${Math.round(share * 100)}%`,
      hint: `${tokens(usage.context)} / ${tokens(usage.window)} token. Gõ /compact để thu gọn. Chi phí cuộc này ≈ $${cost.toFixed(cost < 1 ? 3 : 2)} (giá API; dùng gói Claude thì không tốn thêm)`
    }}>
      <span className={`grid size-7 shrink-0 place-items-center ${tint}`} role="img" aria-label={`Ngữ cảnh ${Math.round(share * 100)}%`}>
        <svg viewBox="0 0 20 20" className="size-[18px] -rotate-90">
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="3" />
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
            strokeDasharray={`${Math.max(0.5, share * 50.27)} 50.27`} />
        </svg>
      </span>
    </Tooltip>
  )
}

/** Messages typed while Claude is answering, waiting their turn; each can be taken back. */
export function QueueList() {
  const queued = useAssistant(useShallow((s) => (s.chatId ? s.queue[s.chatId] : undefined) ?? []))
  const unqueue = useAssistant((s) => s.unqueue)
  if (!queued.length) return null
  return (
    <ul className="space-y-1 px-3 pt-2.5">
      {queued.map((draft, i) => (
        <li key={i} className="flex items-center gap-1.5 rounded-xl bg-mist px-2.5 py-1 text-[12px] text-neutral-600">
          <Clock size={12} className="shrink-0 text-neutral-400" />
          <span className="min-w-0 flex-1 truncate" title={draft.text}>{draft.text || 'Ảnh, file đính kèm'}</span>
          <span className="shrink-0 text-[11px] text-neutral-400">gửi khi Claude xong</span>
          <button type="button" aria-label="Bỏ tin chờ gửi" onClick={() => unqueue(i)}
            className="grid size-4 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white"><X size={11} /></button>
        </li>
      ))}
    </ul>
  )
}
