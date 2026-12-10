import { useCallback, useEffect, useState } from 'react'
import { Popup } from '../../../core/renderer/components/ui/Popup'
import { ShareRooms } from '../../../core/renderer/components/ui/ShareRooms'
import { reportError } from '../../../core/renderer/store'
import type { LanShareChoices } from '../../../core/shared/lan'
import type { Dream } from '../shared/types'
import { api } from './api'

/** Shares a story into a chat room: one card per room. Guests see the cover and description on the intro page. */
export function ShareDialog({ dream, onClose }: { dream: Dream; onClose: () => void }) {
  const [rooms, setRooms] = useState<LanShareChoices | null>(null)
  const load = useCallback(() => api.share.info(dream.id).then(setRooms, reportError), [dream.id])
  useEffect(() => void load(), [load])
  return (
    <Popup title="Chia sẻ truyện" onClose={onClose}>
      <p className="mb-2.5 text-[12px] text-neutral-600">Mọi người trong phòng sẽ đọc được truyện này dạng trình chiếu: chạm nửa phải để sang tiếp, nửa trái để lùi. Họ không sửa được gì. Nhạc và tiếng bạn tự thêm vào truyện cũng được gửi cho người trong phòng nghe.</p>
      <ShareRooms kind="dream" choices={rooms} onShare={async (roomId) => (await api.share.to(dream.id, roomId), await load())} />
    </Popup>
  )
}
