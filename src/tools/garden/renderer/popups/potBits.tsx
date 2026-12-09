/** Shared pieces for pots: level, effect, use button. */
import { decorById } from '../../shared/catalog'
import { potCopies } from '../../shared/game'
import { potEffect, potLevel } from '../../shared/pots'
import { useGarden } from '../store'

/** Current level and how many more are needed to level up. */
export function PotMeter({ id }: { id: string }) {
  const copies = useGarden((s) => potCopies(s.garden, id))
  const { level, into, need } = potLevel(copies)
  if (!level) {
    const price = decorById.get(id)!.price
    return <span className="text-[10px] text-neutral-400">{price === 'spin' ? '🎡 Chỉ vòng quay' : price === 'gift' ? '🎁 Quà sự kiện' : 'Chưa có'}</span>
  }
  return (
    <span className="flex w-full flex-col items-center gap-0.5" title={`Thêm ${need - into} chậu này nữa để lên cấp ${level + 1}`}>
      <span className="text-[10px] font-bold">Cấp {level} · {into}/{need}</span>
      <span className="h-1 w-4/5 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(into / need) * 100}%` }} /></span>
    </span>
  )
}

export function PotEffect({ id }: { id: string }) {
  const copies = useGarden((s) => potCopies(s.garden, id))
  const effect = potEffect(id, copies)
  return <span className={`text-[10px] leading-tight ${effect ? 'font-bold text-violet-600' : 'text-neutral-400'}`}>{effect ?? 'Không hiệu ứng'}</span>
}

export function UsePot({ id }: { id: string }) {
  const { garden, act } = useGarden()
  if (garden.decor.pot === id) return <span className="py-1 text-[11px] font-bold text-leaf">✔ Đang dùng</span>
  if (!potCopies(garden, id)) return null
  return <button type="button" className="garden-button bg-linear-to-b from-sky-400 to-sky-600 px-3 py-0.5 text-[11px]" onClick={() => void act({ type: 'equip', id })}>Dùng</button>
}
