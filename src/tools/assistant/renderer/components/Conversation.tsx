import { useShallow } from 'zustand/react/shallow'
import { ChatScroll } from '../../../../core/renderer/chat/ChatScroll'
import { useAssistant } from '../store'
import type { Message } from '../../shared/types'
import { useEffect, useState } from 'react'
import { useNotices } from '../../../../core/renderer/notice/notices'
import { rendererTools } from '../../../renderer'
import mark from '../assets/mark.svg'
import { ChangeSummary } from './ChangeSummary'
import { MessageView } from './MessageView'
import { PermissionCard } from './PermissionCard'
import { RetryRow } from './Retry'
import { TaskPanel } from './TaskPanel'

const NO_MESSAGES: Message[] = []

/** Real questions about Our World for look-up-only chats, keyed by mini app id so a renamed app shows its current name. */
const LOOKUP_IDEAS: [string, (name: string) => string][] = [
  ['chat-room', (n) => `Hướng dẫn sử dụng app ${n}`],
  ['dream', (n) => `Cách sửa nhân vật trong ${n}`],
  ['garden', (n) => `Làm sao để săn hạt hiếm trong ${n}?`],
  ['compose', (n) => `Cách gắn nhạc YouTube và đổi tone trong ${n}`],
  ['aptis', (n) => `Nên bắt đầu ôn từ đâu trong ${n}?`],
  ['interview', (n) => `Cách để ${n} phân tích CV theo JD`],
  ['avatar', (n) => `Cách dùng ${n} thay webcam qua OBS`],
  ['voice-assistant', (n) => `${n} chép lời và gợi ý câu đáp thế nào?`],
  ['chat-room', (n) => `Làm sao chia sẻ giấc mơ vào ${n}?`]
]

const CODE_IDEAS = ['Giải thích cách sử dụng', 'App này là gì?', 'Mô phỏng một lần chạy cho tôi']

/** Four lookup questions, picked anew each time the welcome shows. */
function lookupIdeas(): string[] {
  const ideas = LOOKUP_IDEAS.flatMap(([id, ask]) => {
    const tool = rendererTools.find((t) => t.info.id === id)
    return tool ? [ask(tool.info.name)] : []
  })
  return ideas.sort(() => Math.random() - 0.5).slice(0, 4)
}

function Welcome() {
  const setDraft = useAssistant((s) => s.setDraft)
  const fullAccess = useAssistant((s) => s.settings.fullAccess)
  const focus = useAssistant((s) => s.chats.find((c) => c.id === s.chatId)?.focus ?? s.newFocus)
  const name = focus === 'app' ? 'Our World' : rendererTools.find((t) => t.info.id === focus)?.info.name
  const [ideas] = useState(lookupIdeas)
  if (focus) {
    return (
      <div className="m-auto grid max-w-[340px] justify-items-center gap-3 p-4 text-center">
        <img src={mark} alt="" width={48} height={48} className="size-12" />
        <p className="text-[16px] font-semibold">Sửa {name ?? focus}</p>
        <p className="text-neutral-500">
          Claude đọc và sửa code, giao diện ngay tại đây như ở terminal.{' '}
          {fullAccess ? 'Đang Auto: Claude tự sửa và chạy lệnh từ đầu tới cuối, không hỏi.' : 'Đang Manual: mỗi lần sửa file hay chạy lệnh đều chờ bạn cho phép.'}{' '}
          Muốn thấy thay đổi trong app thì bấm <b>Cập nhật ngay</b> ở màn hình chính, lúc nào tiện.
        </p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {CODE_IDEAS.map((idea) => <button key={idea} type="button" className="chip !text-[12px]" onClick={() => setDraft({ text: idea })}>{idea}</button>)}
        </div>
      </div>
    )
  }
  return (
    <div className="m-auto grid max-w-[340px] justify-items-center gap-3 p-4 text-center">
      <img src={mark} alt="" width={48} height={48} className="size-12" />
      <p className="text-[16px] font-semibold">Hôm nay mình làm gì?</p>
      <div className="flex flex-wrap justify-center gap-1.5">
        {ideas.map((idea) => <button key={idea} type="button" className="chip !text-[12px]" onClick={() => setDraft({ text: idea })}>{idea}</button>)}
      </div>
    </div>
  )
}

/** The open chat's messages, with Claude's permission questions right under the reply being written. */
export function Conversation() {
  const chatId = useAssistant((s) => s.chatId)
  const list = useAssistant((s) => (s.chatId ? s.messages[s.chatId] : undefined) ?? NO_MESSAGES)
  const permissions = useAssistant(useShallow((s) => s.permissions.filter((p) => p.chatId === s.chatId)))
  const busy = useAssistant((s) => !!s.chatId && s.busy.includes(s.chatId))
  const retrying = useAssistant((s) => s.retries.some((r) => r.chatId === s.chatId))
  const remote = useAssistant((s) => !!s.chats.find((c) => c.id === s.chatId)?.remote)
  // While this chat is on screen, its "reply finished" card is not needed (a device notification still comes when the app is behind).
  useEffect(() => {
    if (!chatId) return
    useNotices.getState().watch(`assistant:${chatId}`, true)
    return () => useNotices.getState().watch(`assistant:${chatId}`, false)
  }, [chatId])
  if (!chatId || !list.length) return <div className="flex min-h-0 flex-1 flex-col"><Welcome /></div>
  const last = list.at(-1)!
  const failed = last.role === 'assistant' && last.status === 'error'
  // Grows with every streamed character, so the view keeps following a reply being written.
  const size = list.length + last.blocks.reduce((n, b) => n + (b.type === 'text' ? b.text.length : 50), 0) + permissions.length + Number(failed) + Number(retrying)
  const asking = permissions.map((p) => <PermissionCard key={p.id} permission={p} />)
  return (
    <>
    <ChatScroll count={size} lastMine={last.role === 'user'}>
      <div className="space-y-4 px-4 py-3.5 text-[14px]">
        {list.map((message, i) => (
          <MessageView key={message.id} message={message} after={i === list.length - 1 ? asking : undefined} />
        ))}
        {last.role === 'user' && asking}
        {failed && !busy && !remote && <RetryRow chatId={chatId} />}
      </div>
    </ChatScroll>
    <TaskPanel messages={list} busy={busy} />
    <ChangeSummary messages={list} />
    </>
  )
}
