import { useCallback, useEffect, useState } from 'react'
import { rarityOf, speciesById } from '../../shared/catalog'
import type { GardenShareInfo } from '../../shared/help'
import { ShareRooms } from '../../../../core/renderer/components/ui/ShareRooms'
import { reportError } from '../../../../core/renderer/store'
import { span } from '../format'
import { api } from '../api'
import { Popup } from './bits'

const clock = (at: number) => new Date(at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })

/** Shares the garden with other devices on the same network: choose a room, stop sharing, see who watered on your behalf. */
/** Reads the share info and refreshes regularly, because guests watering changes the log. */
function useShareInfo() {
  const [info, setInfo] = useState<GardenShareInfo | null>(null)
  const load = useCallback(async () => {
    try {
      setInfo(await api.share.info())
    } catch (error) {
      reportError(error)
    }
  }, [])
  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), 5000)
    return () => clearInterval(timer)
  }, [load])
  return { info, load }
}

/** Ask friends: choose a room to invite everyone in it to view the plant and water it. */
export function Share() {
  const { info, load } = useShareInfo()
  return (
    <Popup title="Nhờ bạn bè tưới giúp" tall>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto text-[12px]">
        <p className="text-neutral-600">Chọn phòng để mời mọi người trong phòng vào xem cây và tưới giúp. Mỗi thiết bị tưới cách nhau đúng bằng thời gian chờ của bạn, thoát vào lại phòng cũng không đặt lại được.</p>
        <ShareRooms kind="garden" choices={info} onShare={async (roomId) => (await api.share.to(roomId), await load())} onStop={async (shareId) => (await api.share.stop(shareId), await load())} />
      </div>
    </Popup>
  )
}

/** Helper watering log: who watered, from which address, when, and how much it helped the plant grow. */
export function HelpLog() {
  const { info } = useShareInfo()
  return (
    <Popup title="Nhật ký tưới hộ" tall>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto text-[12px]">
        {info && info.log.length === 0 && <p className="text-neutral-500">Chưa có ai tưới hộ.</p>}
        <ul className="space-y-1">
          {info?.log.slice(0, 50).map((entry) => (
            <li key={`${entry.at}-${entry.address}-${entry.name}`} className="rounded-xl bg-white px-3 py-2 shadow-sm">
              <p className="break-words"><b>{entry.name}</b> <span className="text-neutral-400">{entry.address}</span></p>
              <p className="break-words text-neutral-500">{speciesById.has(entry.species) ? `${speciesById.get(entry.species)!.name} (${rarityOf(speciesById.get(entry.species)!.rarity).name})` : ''} · +{span(entry.gain)} · {clock(entry.at)}</p>
            </li>
          ))}
        </ul>
      </div>
    </Popup>
  )
}
