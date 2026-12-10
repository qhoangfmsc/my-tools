import { BookOpen, Link as LinkIcon, Sprout, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import appIcon from '../assets/app-icon.png'
import { LAN_LIMITS, lanPaths } from '../../shared/lan'
import { shareImageOf } from '../../shared/share-cards'
import { ChatScroll } from '../chat/ChatScroll'
import { useNotices } from '../notice/notices'
import { Thread } from '../chat/Thread'
import { Shell } from './Shell'
import { INPUT, BUTTON } from './styles'
import type { Chat as ChatState } from './useRoom'

/** Adds a "room host" label when the name does not already say so (the default name is already "Room host"). */
const hostTag = (name: string) => (name.trim().toLowerCase() === 'chủ phòng' ? '' : ' · chủ phòng')

/** Tag of the chat's notices: the chat claims it while its newest message is in view. */
export const CHAT_TAG = 'chat'

/** Icon of the invite card by share kind; an unknown kind uses the link icon. */
const KIND_ICON: Record<string, LucideIcon> = { garden: Sprout, dream: BookOpen }

export function Chat({ chat, notice, clearNotice, say, rename }: {
  chat: ChatState
  notice: string
  clearNotice: () => void
  say: (text: string) => Promise<boolean>
  rename: (name: string) => Promise<void>
}) {
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [listing, setListing] = useState(false)
  const [offlineLong, setOfflineLong] = useState(false)
  // While the newest message is in view, new messages need no notice.
  const [away, setAway] = useState(false)
  const watch = useNotices((s) => s.watch)
  useEffect(() => {
    watch(CHAT_TAG, !away)
    return () => watch(CHAT_TAG, false)
  }, [away, watch])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(clearNotice, 3000)
    return () => clearTimeout(timer)
  }, [notice, clearNotice])
  // Losing connection for a few seconds is normal; longer, and it says plainly that nobody is hosting.
  const online = chat.online
  useEffect(() => {
    if (online) return setOfflineLong(false)
    const timer = setTimeout(() => setOfflineLong(true), 10_000)
    return () => clearTimeout(timer)
  }, [online])

  const submit = () => {
    const value = text.trim()
    if (!value) return
    void say(value).then((sent) => sent && setText(''))
  }

  return (
    <Shell fixed>
      <header className="flex items-center gap-2.5 border-b border-black/5 bg-petal px-3.5 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <img src={appIcon} width={32} height={32} alt="" />
        <div className="flex min-w-0 flex-1 flex-col">
          <b className="truncate">{chat.room.name}</b>
          <button type="button" className="cursor-pointer self-start text-[13px] text-brand" onClick={() => setListing((v) => !v)}>{chat.members.length} người trong phòng</button>
        </div>
        <span className={`size-2.5 rounded-full ${online ? 'bg-leaf' : 'bg-neutral-300'}`} role="status" aria-label={online ? 'Đang kết nối' : 'Mất kết nối'} />
      </header>

      {listing && (
        <section className="flex flex-col gap-1 bg-blush px-3.5 py-2.5 text-[14px]">
          {chat.members.map((m) => (
            <p key={m.id}>{m.name}{m.host && <small className="text-neutral-400">{hostTag(m.name)}</small>}{m.id === chat.me.id && <small className="text-neutral-400"> · bạn</small>}</p>
          ))}
          {editing === null ? (
            <button type="button" className="cursor-pointer self-start text-[13px] text-brand" onClick={() => setEditing(chat.me.name)}>Đổi tên của tôi</button>
          ) : (
            <form className="mt-1 flex gap-2" onSubmit={(e) => (e.preventDefault(), void rename(editing).then(() => setEditing(null)))}>
              <input className={`${INPUT} flex-1 py-1.5`} value={editing} maxLength={LAN_LIMITS.name} aria-label="Tên mới" autoFocus onChange={(e) => setEditing(e.target.value)} />
              <button type="submit" className="btn px-4 text-[14px]">Lưu</button>
            </form>
          )}
        </section>
      )}

      {!online && <p className="bg-amber-50 px-3.5 py-2 text-[13px] text-amber-800" role="alert">{offlineLong ? 'Chưa có ai host: Our Globe trên máy chủ đang tắt, máy đang ngủ hoặc bạn rời mạng này. Trang sẽ tự nối lại.' : 'Mất kết nối, đang nối lại…'}</p>}

      <ChatScroll count={chat.messages.length} lastMine={chat.messages.at(-1)?.from === chat.me.id} onAway={setAway}>
        <div className="flex flex-1 flex-col px-3.5 pt-1 pb-3">
          {chat.messages.length === 0 && <p className="m-auto text-center text-neutral-400">Chưa có tin nhắn nào. Nhắn câu đầu tiên đi!</p>}
          <Thread messages={chat.messages} isMine={(m) => m.from === chat.me.id} card={(m) => {
            const Icon = KIND_ICON[m.share!.kind] ?? LinkIcon
            // An invite card that opens a shared item (e.g. a garden).
            return (
              <a href={lanPaths.share(m.share!.id)} className="block w-[240px] max-w-full overflow-hidden rounded-2xl border border-leaf/25 bg-leaf-soft text-ink no-underline transition active:scale-[0.98] md:w-[260px]">
                <img src={shareImageOf(m.share!.kind)} alt="" className="block aspect-[16/9] w-full object-cover" loading="lazy" />
                <span className="flex items-center gap-2 px-2.5 py-2">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-leaf"><Icon size={14} /></span>
                  <span className="min-w-0 leading-tight"><b className="block text-[13px] font-semibold break-words">{m.text}</b><span className="text-[11px] font-medium text-leaf">Bấm để mở</span></span>
                </span>
              </a>
            )
          }} />
        </div>
      </ChatScroll>

      {notice && <p className="mx-3.5 mb-1.5 rounded-xl bg-leaf-soft px-3 py-1.5 text-center text-[13px] text-leaf" role="status">{notice}</p>}
      <form className="flex gap-2 border-t border-black/5 bg-white px-3.5 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]" onSubmit={(e) => (e.preventDefault(), submit())}>
        <input className={`${INPUT} flex-1`} value={text} maxLength={LAN_LIMITS.text} placeholder="Nhắn vào phòng…" aria-label="Tin nhắn" enterKeyHint="send" autoComplete="off" onChange={(e) => setText(e.target.value)} />
        <button type="submit" className={BUTTON} disabled={!text.trim()}>Gửi</button>
      </form>
    </Shell>
  )
}
