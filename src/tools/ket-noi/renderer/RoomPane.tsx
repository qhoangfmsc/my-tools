import { Check, Copy, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { HOST_ID, LAN_LIMITS, lanPaths, type LanRoomView } from '../../../core/shared/lan'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { Thread } from '../../../core/renderer/chat/Thread'
import { useKetNoi } from './store'

/** Thẻ mời trong chat: ảnh thiệp, tên mục chia sẻ và nút chép link (giống thẻ khách thấy trên web). */
function ShareCard({ title, link, mine }: { title: string; link: string | null; mine: boolean }) {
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
      <img src="./og-card.jpg" alt="" className="block w-full" />
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <b className="min-w-0 break-words">{title}</b>
        {link && <button type="button" className="btn btn-soft shrink-0" onClick={copy}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? 'Đã chép' : 'Chép link'}</button>}
      </div>
    </div>
  )
}

/** Khung chat của một phòng: danh sách tin cuộn được và ô nhập ở dưới. */
export function RoomPane({ room }: { room: LanRoomView }) {
  const { messages, say } = useKetNoi()
  const list = messages[room.id] ?? []
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  // Phải có ngoặc nhọn: scrollIntoView trả về Promise, React sẽ tưởng là hàm dọn dẹp và làm sập màn.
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
          card={(m) => <ShareCard title={m.text} link={room.url ? new URL(lanPaths.share(m.share!.id), room.url).href : null} mine={m.from === HOST_ID} />} />
        <div ref={end} />
      </div>
      <form className="mt-2 flex shrink-0 items-center gap-2" onSubmit={(e) => (e.preventDefault(), send())}>
        <input className="field min-w-0 flex-1" value={text} maxLength={LAN_LIMITS.text} disabled={!room.online} placeholder={room.online ? 'Nhắn vào phòng…' : 'Phòng đang không kết nối'} onChange={(e) => setText(e.target.value)} />
        <IconButton icon={Send} label="Gửi" tip={{ title: 'Gửi', keys: 'Enter' }} disabled={!room.online || !text.trim()} className="ib-dark" onClick={send} />
      </form>
    </div>
  )
}
