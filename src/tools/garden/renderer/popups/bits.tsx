/** Mảnh nhỏ dùng chung: khung cửa sổ, giá tiền, nhãn bậc hiếm, quà. */
import type { ReactNode } from 'react'
import { Popup as CorePopup } from '../../../../core/renderer/components/ui/Popup'
import { rarityOf, type Price, type Rarity } from '../../shared/catalog'
import { useGarden } from '../store'

/** Cửa sổ nhỏ của vườn: khung chung của app, thêm màu giấy. */
export function Popup({ title, tall, children }: { title: string; tall?: boolean; children: ReactNode }) {
  const open = useGarden((s) => s.open)
  return <CorePopup title={title} tall={tall} className="bg-[#fffaf0]" onClose={() => open(null)}>{children}</CorePopup>
}

/** Hàng nút đổi ngăn trong một cửa sổ cao cố định. */
export function Tabs<T extends string>({ items, current, onSelect }: { items: readonly (readonly [T, string])[]; current: T; onSelect: (id: T) => void }) {
  return (
    <div className="mb-2 grid shrink-0 grid-flow-col gap-1">
      {items.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={current === id} className={`chip justify-center ${current === id ? 'chip-on' : ''}`} onClick={() => onSelect(id)}>{label}</button>
      ))}
    </div>
  )
}

/** Đồng vàng tự vẽ: emoji đồng xu của macOS có màu bạc. */
export const Coin = () => (
  <svg viewBox="0 0 20 20" className="inline-block size-[1.1em] shrink-0 align-[-0.18em]" role="img" aria-label="vàng">
    <circle cx="10" cy="10" r="9" fill="#ffc93c" stroke="#d98e00" strokeWidth="2" />
    <circle cx="10" cy="10" r="4.5" fill="none" stroke="#fff3b8" strokeWidth="2" />
  </svg>
)

export const PriceTag = ({ price }: { price: Price }) => (price.gems ? <span>💎 {price.gems}</span> : <span><Coin /> {price.gold}</span>)

export function RarityTag({ rarity }: { rarity: Rarity }) {
  const { name, color } = rarityOf(rarity)
  return (
    <span className={`rounded-full px-2 py-px text-[10px] font-bold [text-shadow:none] ${rarity === 'common' ? 'border border-slate-300 text-slate-500' : 'text-white'}`}
      style={{ background: color }}>{name}</span>
  )
}

/** Viền thẻ theo màu bậc hiếm; Common viền trắng ngả xám cho nhìn thấy được. */
export const rarityBorder = (rarity: Rarity) => ({ borderColor: rarity === 'common' ? '#d5dbe3' : rarityOf(rarity).color })
