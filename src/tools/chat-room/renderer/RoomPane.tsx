import { Check, Copy, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { HOST_ID, LAN_LIMITS, lanPaths, type LanRoomView } from '../../../core/shared/lan'
import { shareImageOf } from '../../../core/shared/share-cards'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { Thread } from '../../../core/renderer/chat/Thread'
import { useChatRoom } from './store'

/** Invite card in chat: card image, shared item name and a copy-link button (like the card guests see on the web). */
function ShareCard({ kind, title, link, mine }: { kind: string; title: string; link: string | null; mine: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    if (!link) return
    void navigator.clipboard.writeText(link).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  return (
    <div className={`w-full max-w-[300px] overflow-hidden rounded-2xl border ${mine ? 'border-brand/30' : 'border-leaf/30'} bg-leaf-soft`}>
      <img src={`.${shareImageOf(kind)}`} alt="" className="block w-full" />
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <b className="min-w-0 break-words">{title}</b>
        {link && <button type="button" className="btn btn-soft shrink-0" onClick={copy}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? 'Đã chép' : 'Chép link'}</button>}
      </div>
    </div>
  )
}

/** A room's chat frame: a scrollable message list with the input box below. */
export function RoomPane({ room }: { room: LanRoomView }) {
  const { messages, say } = useChatRoom()
  const list = messages[room.id] ?? []
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  // Braces are required: scrollIntoView returns a Promise, React would take it for a cleanup function and crash the screen.
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [list.length])

  const send = () => {
    if (!text.trim() || !room.online) return
    void say(room.id, text)
    setText('')
  }

  return (
    <div className="card flex min-h-0 flex-1 flex-col p-3">
      <div className="scroll min-h-0 flex-1 overflow-y-auto pr-1 select-text">
        {list.length === 0 && <p className="py-6 text-center text-neutral-400">Chưa có tin nhắn nào.</p>}
        <Thread messages={list} isMine={(m) => m.from === HOST_ID}
          card={(m) => <ShareCard kind={m.share!.kind} title={m.text} link={room.url ? new URL(lanPaths.share(m.share!.id), room.url).href : null} mine={m.from === HOST_ID} />} />
        <div ref={end} />
      </div>
      <form className="mt-2 flex shrink-0 items-center gap-2" onSubmit={(e) => (e.preventDefault(), send())}>
        <input className="field min-w-0 flex-1" value={text} maxLength={LAN_LIMITS.text} disabled={!room.online} placeholder={room.online ? 'Nhắn vào phòng…' : 'Phòng đang không kết nối'} onChange={(e) => setText(e.target.value)} />
        <IconButton icon={Send} label="Gửi" tip={{ title: 'Gửi', keys: 'Enter' }} disabled={!room.online || !text.trim()} className="ib-dark" onClick={send} />
      </form>
    </div>
  )
}
