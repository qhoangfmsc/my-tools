import { Check, Link2Off, Share2 } from 'lucide-react'
import { useState } from 'react'
import type { LanShareChoices } from '../../../shared/lan'
import { reportError } from '../../store'

/**
 * Danh sách phòng để chia sẻ một mục của mini app vào chat: mỗi phòng một thẻ có ảnh thiệp.
 * Chưa chia sẻ thì có nút "Chia sẻ vào chat"; xong hiện "Đã chia sẻ" (kèm nút dừng), không có gì thêm.
 */
export function ShareRooms({ choices, onShare, onStop }: { choices: LanShareChoices | null; onShare(roomId: string): Promise<void>; onStop(shareId: string): Promise<void> }) {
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
      {!choices.running && <p className="rounded-2xl bg-amber-50 px-3 py-2 text-amber-800">Chưa mở phòng. Vào mini app <b>Kết nối</b> bật <b>Mở phòng</b> trước, rồi quay lại đây.</p>}
      {choices.running && choices.rooms.length === 0 && <p className="rounded-2xl bg-amber-50 px-3 py-2 text-amber-800">Máy chưa kết nối mạng nào nên chưa có phòng để chia sẻ.</p>}
      {choices.rooms.map((room) => {
        const current = choices.shares.find((s) => s.roomId === room.id)
        return (
          <div key={room.id} className="space-y-2 rounded-2xl bg-white px-3 py-2.5 shadow-sm">
            <img src="./og-card.jpg" alt="" className="w-full rounded-xl" />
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
