import { Check, Link2Off, Share2 } from 'lucide-react'
import { useState } from 'react'
import type { LanShareChoices } from '../../../shared/lan'
import { shareImage, type ShareKind } from '../../../shared/share-cards'
import { reportError } from '../../store'

/**
 * List of rooms for sharing a mini app item into chat: one card per room with the mini app's card image (`kind`).
 * Not shared yet shows a "Share to chat" button; once done it shows "Shared" (with a stop button), nothing more.
 */
export function ShareRooms({ kind, choices, onShare, onStop }: { kind: ShareKind; choices: LanShareChoices | null; onShare(roomId: string): Promise<void>; onStop(shareId: string): Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    try {
      await work()
    } catch (error) {
      reportError(error)
    } finally {
      setBusy(false)
    }
  }
  if (!choices) return null
  return (
    <div className="space-y-2.5 text-[12px]">
      {!choices.running && <p className="rounded-2xl bg-amber-50 px-3 py-2 text-amber-800">Chưa mở phòng. Vào mini app <b>Phòng chat</b> bật <b>Mở phòng</b> trước, rồi quay lại đây.</p>}
      {choices.running && choices.rooms.length === 0 && <p className="rounded-2xl bg-amber-50 px-3 py-2 text-amber-800">Máy chưa kết nối mạng nào nên chưa có phòng để chia sẻ.</p>}
      {choices.rooms.map((room) => {
        const current = choices.shares.find((s) => s.roomId === room.id)
        return (
          <div key={room.id} className="space-y-2 rounded-2xl bg-white px-3 py-2.5 shadow-sm">
            <img src={`.${shareImage(kind)}`} alt="" className="w-full rounded-xl" />
            <p className="font-bold break-words">{room.name}</p>
            {current ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1 font-semibold text-leaf"><Check size={14} />Đã chia sẻ</span>
                <button type="button" className="btn btn-soft" disabled={busy} onClick={() => void run(() => onStop(current.id))}><Link2Off size={13} />Dừng chia sẻ</button>
              </div>
            ) : (
              <button type="button" className="btn w-full" disabled={busy} onClick={() => void run(() => onShare(room.id))}><Share2 size={13} />Chia sẻ vào chat</button>
            )}
          </div>
        )
      })}
    </div>
  )
}
