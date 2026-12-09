import { Check, Copy } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useRef, useState } from 'react'
import { Popup } from '../../../core/renderer/components/ui/Popup'
import { defaultInvite, type LanBlockedView, type LanRoomView } from '../../../core/shared/lan'
import { api } from './api'
import { useKetNoi } from './store'

/** Mã QR dạng SVG cho địa chỉ phòng; điện thoại quét bằng camera là mở được trang. */
function Qr({ url }: { url: string }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let alive = true
    void QRCode.toString(url, { type: 'svg', margin: 1, width: 132, color: { dark: '#222a39', light: '#0000' } }).then((value) => alive && setSvg(value))
    return () => {
      alive = false
    }
  }, [url])
  // SVG do chính thư viện sinh ra từ địa chỉ của máy này, không chứa nội dung của người khác.
  return <div role="img" aria-label="Mã QR để vào phòng" className="size-[132px] shrink-0 rounded-2xl bg-white p-1 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
}

/** Chia sẻ phòng: lời nhắn, thiệp mời bên dưới, một nút chép cả lời nhắn lẫn link. Link không hiện ra cho khỏi rối. */
export function SharePopup({ room, onClose }: { room: LanRoomView; onClose: () => void }) {
  const [custom, setCustom] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const act = useKetNoi((s) => s.act)
  const [name, setName] = useState(room.name)
  const invite = custom ?? defaultInvite(room.name)
  const saveName = () => {
    const next = name.trim()
    if (!next) return setName(room.name)
    if (next !== room.name) void act(() => api.renameRoom(room.id, next))
  }
  // Đóng cửa sổ khi chưa rời ô nhập thì vẫn phải lưu tên vừa gõ.
  const latest = useRef(saveName)
  latest.current = saveName
  useEffect(() => () => latest.current(), [])
  const copy = () => {
    if (!room.url) return
    void navigator.clipboard.writeText(`${invite.trim()}\n${room.url}`).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }
  return (
    <Popup title="Chia sẻ phòng" width="max-w-[400px]" onClose={onClose}>
      <div className="space-y-3 text-[12px]">
        <div className="space-y-1">
          <label htmlFor="share-room-name" className="font-semibold">Tên phòng <span className="font-normal text-neutral-400">(ai vào cũng thấy tên này)</span></label>
          <input id="share-room-name" className="field w-full py-1.5" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && saveName()} />
        </div>
        <div className="space-y-1">
          <label htmlFor="share-invite" className="font-semibold">Lời nhắn kèm theo <span className="font-normal text-neutral-400">(sửa tuỳ ý)</span></label>
          <textarea id="share-invite" rows={3} value={invite} maxLength={300} onChange={(e) => setCustom(e.target.value)} className="field w-full resize-none py-1.5 select-text" />
        </div>
        <img src="./og-card.jpg" alt="Thiệp mời Our Globe" className="w-full rounded-xl" />
        <button type="button" className="btn w-full py-2" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Đã sao chép' : 'Sao chép lời nhắn và link'}</button>
        <p className="text-neutral-500">Chỉ vào được khi người nhận dùng chung Wi‑Fi với máy này và Our Globe đang mở phòng.</p>
        {room.url && (
          <div className="flex items-center gap-3 rounded-2xl bg-petal p-2.5">
            <Qr url={room.url} />
            <p className="text-neutral-600">Hoặc đưa điện thoại quét mã này bằng camera.</p>
          </div>
        )}
      </div>
    </Popup>
  )
}

/** Ai đang trong phòng (mời ra, chặn) và những thiết bị đã bị chặn. */
export function MembersPopup({ room, blocked, onClose }: { room: LanRoomView; blocked: LanBlockedView[]; onClose: () => void }) {
  const act = useKetNoi((s) => s.act)
  return (
    <Popup title={`Trong phòng (${room.members.length})`} width="max-w-[420px]" onClose={onClose}>
      <div className="space-y-3 text-[12px]">
        {room.members.length === 0 && <p className="text-neutral-500">Chưa có thiết bị nào.</p>}
        <ul className="space-y-1.5">
          {room.members.map((m) => (
            <li key={m.id} className="rounded-xl bg-petal px-3 py-2">
              <p className="break-words"><b>{m.name}</b> <span className="text-neutral-400">{m.address}</span></p>
              <div className="mt-1.5 flex gap-2">
                <button type="button" className="btn btn-soft" onClick={() => void act(() => api.kick(room.id, m.id))}>Mời ra</button>
                <button type="button" className="btn btn-soft" onClick={() => void act(() => api.block(m.id))}>Chặn</button>
              </div>
            </li>
          ))}
        </ul>
        {blocked.length > 0 && (
          <section className="space-y-1.5">
            <h3 className="font-semibold tracking-wide text-rose-600 uppercase">Đã chặn</h3>
            {blocked.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2">
                <span className="min-w-0 break-words">{d.name} <span className="text-neutral-400">{d.address}</span></span>
                <button type="button" className="shrink-0 cursor-pointer font-medium text-brand" onClick={() => void act(() => api.unblock(d.id))}>Bỏ chặn</button>
              </div>
            ))}
          </section>
        )}
      </div>
    </Popup>
  )
}
