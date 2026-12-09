/** Shared small pieces: window frame, price, rarity tier label, gift. */
import type { ReactNode } from 'react'
import { Popup as CorePopup } from '../../../../core/renderer/components/ui/Popup'
import { rarityOf, type Price, type Rarity } from '../../shared/catalog'
import { useGarden } from '../store'

/** The garden's small window: the app's shared frame, plus paper colour. */
export function Popup({ title, tall, children }: { title: string; tall?: boolean; children: ReactNode }) {
  const open = useGarden((s) => s.open)
  return <CorePopup title={title} tall={tall} className="bg-[#fffaf0]" onClose={() => open(null)}>{children}</CorePopup>
}

/** A row of buttons switching shelves inside a window of fixed height. */
export function Tabs<T extends string>({ items, current, onSelect }: { items: readonly (readonly [T, string])[]; current: T; onSelect: (id: T) => void }) {
  return (
    <div className="mb-2 grid shrink-0 grid-flow-col gap-1">
      {items.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={current === id} className={`chip justify-center ${current === id ? 'chip-on' : ''}`} onClick={() => onSelect(id)}>{label}</button>
      ))}
    </div>
  )
}

/** A hand-drawn gold coin: the macOS coin emoji is silver. */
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

/** Card border by rarity colour; Common gets a greyish-white border so it is visible. */
export const rarityBorder = (rarity: Rarity) => ({ borderColor: rarity === 'common' ? '#d5dbe3' : rarityOf(rarity).color })
